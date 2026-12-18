import User from '../models/User.js';
import Wallet from '../models/Wallet.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import walletService from '../services/walletService.js';
import notificationService from '../services/notificationService.js';

/**
 * GET /api/admin/wallets
 * List users with their wallet balances for the admin coin management UI.
 */
export const listUserWallets = asyncHandler(async (req, res) => {
  const { search, page = 1, limit = 50 } = req.query;
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (p - 1) * l;

  const query = {};
  if (search && String(search).trim()) {
    const re = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: re }, { email: re }, { mobile: re }];
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .select('name email mobile role status avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l)
      .lean(),
    User.countDocuments(query),
  ]);

  const userIds = users.map((u) => u._id);
  const wallets = await Wallet.find({ user: { $in: userIds } }).lean();
  const walletByUser = new Map(wallets.map((w) => [String(w.user), w]));

  const items = users.map((u) => {
    const w = walletByUser.get(String(u._id));
    return {
      ...u,
      wallet: {
        balance: w?.balance ?? 0,
        purchased: w?.purchased ?? 0,
        earned: w?.earned ?? 0,
        used: w?.used ?? 0,
      },
    };
  });

  res.json({ users: items, total, page: p, pages: Math.ceil(total / l) || 1, limit: l });
});

/**
 * POST /api/admin/wallets/:userId/adjust
 * Body: { action: 'add'|'deduct', amount: number, reason?: string }
 */
export const adjustUserCoins = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { action, amount, reason } = req.body || {};

  const user = await User.findById(userId).select('name email role status');
  if (!user) throw new ApiError(404, 'User not found');

  const coins = Number(amount);
  if (!Number.isFinite(coins) || !Number.isInteger(coins) || coins <= 0) {
    throw new ApiError(422, 'Amount must be a positive whole number');
  }
  if (!['add', 'deduct'].includes(action)) {
    throw new ApiError(422, 'Action must be add or deduct');
  }

  const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 300) : '';

  // Pre-check for deduct to give a clear message (service also enforces).
  if (action === 'deduct') {
    const current = await walletService.getWallet(userId);
    if (current.balance < coins) {
      throw new ApiError(400, `Cannot deduct ${coins} coins. ${user.name} only has ${current.balance} coins.`);
    }
  }

  const result = await walletService.adminAdjust(userId, {
    action,
    amount: coins,
    reason: cleanReason,
    adminId: req.user?._id,
  });

  // Notify the user about the adjustment.
  const verb = action === 'add' ? 'added to' : 'deducted from';
  await notificationService.emit(userId, {
    title: action === 'add' ? 'Coins added to your wallet' : 'Coins deducted from your wallet',
    message: `${coins} coin(s) were ${verb} your wallet by admin.${cleanReason ? ` Reason: ${cleanReason}` : ''}`,
    type: 'wallet',
  });

  res.json({
    message: action === 'add'
      ? `${coins} coins added to ${user.name}'s wallet`
      : `${coins} coins deducted from ${user.name}'s wallet`,
    wallet: {
      balance: result.wallet.balance,
      purchased: result.wallet.purchased,
      earned: result.wallet.earned,
      used: result.wallet.used,
    },
    transaction: result.transaction,
    user: { _id: user._id, name: user.name, email: user.email },
  });
});
