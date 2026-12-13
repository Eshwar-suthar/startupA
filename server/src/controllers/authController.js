import User from '../models/User.js';
import Wallet from '../models/Wallet.js';
import { getPlatformSettings } from '../models/Settings.js';
import config from '../config/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { generateToken, generateResetToken } from '../services/tokenService.js';
import walletService from '../services/walletService.js';
import { userResponse } from '../utils/userResponse.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, mobile, password, role } = req.body;

  const safeRole = role === 'employer' ? 'employer' : 'worker';
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const normalizedMobile = String(mobile || '').trim();
  const normalizedName = String(name || '').trim();

  if (!normalizedName || !normalizedEmail || !normalizedMobile || !password) {
    throw new ApiError(422, 'Name, email, mobile, and password are required.');
  }
  if (String(password).length < 6) {
    throw new ApiError(422, 'Password must be at least 6 characters.');
  }

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { mobile: normalizedMobile }],
  });
  if (existing) {
    if (existing.email === normalizedEmail) {
      throw new ApiError(409, 'Email is already registered.');
    }
    throw new ApiError(409, 'Mobile number is already registered.');
  }

  const user = await User.create({
    name: normalizedName,
    email: normalizedEmail,
    mobile: normalizedMobile,
    password,
    role: safeRole,
  });

  await Wallet.findOneAndUpdate({ user: user._id }, { $setOnInsert: { user: user._id } }, { upsert: true, new: true });

  try {
    const settings = await getPlatformSettings();
    const bonusCoins = Number(settings?.earningRules?.signupBonusCoins) || 50;
    await walletService.credit(user._id, bonusCoins, {
      type: 'BONUS',
      description: `Signup bonus - ${bonusCoins} coins`,
      refType: 'user',
      refId: user._id,
      uniqueKey: `signup-bonus-${String(user._id)}`,
    });
  } catch (err) {
    // Signup should not fail because of bonus credit issues.
    console.error('[Auth] Signup bonus credit failed:', err.message);
  }

  const token = generateToken(user._id);
  return res.status(201).json({ success: true, token, user: await userResponse(user) });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    throw new ApiError(422, 'Email and password are required.');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (user.status !== 'active') {
    throw new ApiError(403, 'Your account is not active. Please contact support.');
  }

  const token = generateToken(user._id);
  return res.status(200).json({ success: true, token, user: await userResponse(user) });
});

export const me = asyncHandler(async (req, res) => {
  return res.status(200).json({ success: true, user: await userResponse(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (!currentPassword || !newPassword) {
    throw new ApiError(422, 'Current password and new password are required.');
  }
  if (newPassword.length < 6) {
    throw new ApiError(422, 'New password must be at least 6 characters.');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw new ApiError(404, 'User not found.');
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();
  return res.status(200).json({ success: true, message: 'Password changed successfully.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const response = { success: true, emailSent: false };

  const user = await User.findOne({ email });
  if (user) {
    const resetToken = generateResetToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    // No email provider is configured yet, so we never pretend a link was sent.
    // Outside production we return the token so the flow can be completed and
    // tested end to end. In production the token is never exposed to the client.
    if (config.env !== 'production') {
      response.resetToken = resetToken;
    }
  }
  return res.status(200).json(response);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const token = String(req.body?.token || '').trim();
  const newPassword = String(req.body?.newPassword || '');
  if (!email || !token || !newPassword) {
    throw new ApiError(422, 'Email, token, and new password are required.');
  }
  if (newPassword.length < 6) {
    throw new ApiError(422, 'Password must be at least 6 characters.');
  }

  const user = await User.findOne({
    email,
    passwordResetToken: token,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');
  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  return res.status(200).json({ success: true, message: 'Password reset successful. Please log in.' });
});
