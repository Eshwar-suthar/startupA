import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { workerStats } from '../utils/userResponse.js';

export const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) {
    throw new ApiError(422, 'रेटिंग 1 से 5 के बीच होनी चाहिए।');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'बुकिंग नहीं मिली।');
  if (booking.status !== 'verified') {
    throw new ApiError(400, 'केवल सत्यापित (verified) बुकिंग पर रिव्यू दिया जा सकता है।');
  }

  // A review always targets the worker, so only the employer (the one being
  // served) may create it. Allowing the worker here would let them write a
  // review with themselves as both reviewer and target, inflating their own
  // rating.
  if (String(booking.employer) !== String(req.user._id)) {
    throw new ApiError(403, 'केवल नियोक्ता ही मज़दूर को रिव्यू दे सकते हैं।');
  }
  if (String(booking.worker) === String(req.user._id)) {
    throw new ApiError(400, 'आप अपने आप को रिव्यू नहीं दे सकते।');
  }

  const duplicate = await Review.findOne({ booking: booking._id, reviewer: req.user._id });
  if (duplicate) {
    throw new ApiError(409, 'आप पहले ही इस बुकिंग पर रिव्यू दे चुके हैं।');
  }

  const review = await Review.create({
    booking: booking._id,
    reviewer: req.user._id,
    worker: booking.worker,
    rating: r,
    comment: comment || '',
  });

  res.status(201).json({ review });
});

export const workerReviews = asyncHandler(async (req, res) => {
  const { workerId } = req.params;

  if (!mongoose.isValidObjectId(workerId)) {
    throw new ApiError(404, 'मज़दूर नहीं मिला।');
  }

  const [reviews, stats] = await Promise.all([
    Review.find({ worker: workerId })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 }),
    workerStats(workerId),
  ]);

  res.json({
    reviews,
    avgRating: stats.rating,
    count: stats.reviewCount,
  });
});