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

  const safeRole = role || 'worker';
  if (safeRole !== 'worker' && safeRole !== 'employer') {
    throw new ApiError(422, 'केवल worker या employer की भूमिका चुनें।');
  }

  const normalizedEmail = (email || '').trim().toLowerCase();
  const normalizedMobile = (mobile || '').trim();

  if (!name || !normalizedEmail || !normalizedMobile || !password) {
    throw new ApiError(422, 'सभी आवश्यक फ़ील्ड भरें');
  }
  if (password.length < 6) {
    throw new ApiError(422, 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए');
  }

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { mobile: normalizedMobile }],
  });
  if (existing) {
    if (existing.email === normalizedEmail) {
      throw new ApiError(409, 'इस ईमेल से पहले से खाता मौजूद है।');
    }
    throw new ApiError(409, 'इस मोबाइल नंबर से पहले से खाता मौजूद है।');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    mobile: normalizedMobile,
    password,
    role: safeRole,
  });

  await Wallet.create({ user: user._id });

  const settings = await getPlatformSettings();
  const bonusCoins = Number(settings.earningRules?.signupBonusCoins) || 50;
  await walletService.credit(user._id, bonusCoins, {
    type: 'BONUS',
    description: `रजिस्टर बोनस — ${bonusCoins} Coins`,
    refType: 'user',
    refId: user._id,
    uniqueKey: `signup-bonus-${String(user._id)}`,
  });

  const token = generateToken(user._id);
  res.status(201).json({ token, user: await userResponse(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(422, 'ईमेल और पासवर्ड आवश्यक हैं');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(404, 'गलत ईमेल या पासवर्ड');
  }
  if (user.status !== 'active') {
    throw new ApiError(401, 'आपका खाता निलंबित किया गया है। कृपया सहायता से संपर्क करें।');
  }

  const token = generateToken(user._id);
  res.json({ token, user: await userResponse(user) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: await userResponse(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(422, 'वर्तमान और नया पासवर्ड आवश्यक हैं');
  }
  if (newPassword.length < 6) {
    throw new ApiError(422, 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'वर्तमान पासवर्ड गलत है।');
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'पासवर्ड सफलतापूर्वक बदल गया।' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const message = 'यदि यह ईमेल पंजीकृत है, तो पासवर्ड रीसेट निर्देश भेजे गए हैं।';
  const response = { message };

  const user = await User.findOne({ email: (email || '').trim().toLowerCase() });
  if (user) {
    const resetToken = generateResetToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    if (config.env !== 'production') {
      response.resetToken = resetToken;
    }
  }
  res.json(response);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, token, newPassword } = req.body;
  if (!email || !token || !newPassword) {
    throw new ApiError(422, 'ईमेल, टोकन और नया पासवर्ड आवश्यक हैं');
  }
  if (newPassword.length < 6) {
    throw new ApiError(422, 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए');
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
    passwordResetToken: token,
    passwordResetExpires: { $gt: new Date() },
  });
  if (!user) {
    throw new ApiError(400, 'रीसेट टोकन अमान्य है या समाप्त हो चुका है।');
  }

  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  res.json({ message: 'पासवर्ड सफलतापूर्वक रीसेट हो गया। अब आप लॉगिन कर सकते हैं।' });
});