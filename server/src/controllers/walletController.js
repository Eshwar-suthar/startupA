import Transaction from '../models/Transaction.js';
import asyncHandler from '../utils/asyncHandler.js';
import walletService from '../services/walletService.js';

export const myWallet = asyncHandler(async (req, res) => {
  const wallet = await walletService.getWallet(req.user._id);
  const transactions = await Transaction.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({
    wallet: {
      balance: wallet.balance,
      purchased: wallet.purchased,
      earned: wallet.earned,
      used: wallet.used,
    },
    transactions,
  });
});