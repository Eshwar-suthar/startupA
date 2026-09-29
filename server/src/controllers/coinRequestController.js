import CoinRequest from '../models/CoinRequest.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import paginate, { totalPages } from '../utils/paginate.js';
import notificationService from '../services/notificationService.js';
import walletService, { COIN_PRICE_PER_COIN } from '../services/walletService.js';

export const createRequest = asyncHandler(async (req, res) => {
  const c = Number(req.body.coins);
  if (!Number.isFinite(c) || c <= 0 || c !== Math.floor(c) || c > 100000) {
    throw new ApiError(422, 'सिक्कों की संख्या सही नहीं है।');
  }

  const pending = await CoinRequest.findOne({ user: req.user._id, status: 'pending' });
  if (pending) {
    throw new ApiError(409, 'आपका एक अनुरोध पहले से लंबित है। कृपया एडमिन के निर्णय का इंतज़ार करें।');
  }

  const request = await CoinRequest.create({
    user: req.user._id,
    coins: c,
    rate: COIN_PRICE_PER_COIN,
    price: c * COIN_PRICE_PER_COIN,
  });

  res.status(201).json({ request });
});

export const myRequests = asyncHandler(async (req, res) => {
  const requests = await CoinRequest.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ requests });
});

export const listRequests = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (status) query.status = status;

  const [requests, total] = await Promise.all([
    CoinRequest.find(query)
      .populate('user', 'name mobile email companyName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l),
    CoinRequest.countDocuments(query),
  ]);

  res.json({ requests, total, pages: totalPages(total, l), page: p, limit: l });
});

export const reviewRequest = asyncHandler(async (req, res) => {
  const { action, note } = req.body;
  const request = await CoinRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, 'अनुरोध नहीं मिला।');
  if (request.status !== 'pending') {
    throw new ApiError(409, 'यह अनुरोध पहले ही निपटा दिया जा चुका है।');
  }
  if (action !== 'approve' && action !== 'reject') {
    throw new ApiError(422, 'action approve या reject होना चाहिए।');
  }

  if (action === 'approve') {
    const result = await walletService.credit(request.user, request.coins, {
      type: 'PURCHASE',
      description: `₹${request.price} भुगतान की पुष्टि — ${request.coins} RozCoins खरीदे गए।`,
      refType: 'coinrequest',
      refId: request._id,
      uniqueKey: `coin-request-${request._id}-${request.coins}`,
    });

    request.status = 'approved';
    if (note) request.adminNote = String(note).trim();
    await request.save();

    await notificationService.emit(request.user, {
      title: 'RozCoins जोड़ दिए गए',
      message: `₹${request.price} भुगतान की पुष्टि हो गई। ${request.coins} RozCoins आपके खाते में जोड़ दिए गए।`,
      type: 'wallet',
    });

    return res.json({ request, wallet: result.wallet, transaction: result.transaction });
  }

  request.status = 'rejected';
  if (note) request.adminNote = String(note).trim();
  await request.save();

  await notificationService.emit(request.user, {
    title: 'सिक्का अनुरोध अस्वीकृत',
    message: `आपके ${request.coins} RozCoins के अनुरोध को अस्वीकृत किया गया। ${request.adminNote || ''}`,
    type: 'wallet',
  });

  res.json({ request });
});