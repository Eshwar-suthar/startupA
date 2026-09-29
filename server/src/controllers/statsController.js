import User from '../models/User.js';
import Job from '../models/Job.js';
import Booking from '../models/Booking.js';
import Category from '../models/Category.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getStats = asyncHandler(async (req, res) => {
  const [workers, employers, jobs, categories, bookings] = await Promise.all([
    User.countDocuments({ role: 'worker', status: 'active' }),
    User.countDocuments({ role: 'employer', status: 'active' }),
    Job.countDocuments({ status: 'approved' }),
    Category.countDocuments({ active: true }),
    Booking.countDocuments({}),
  ]);

  res.json({ stats: { workers, employers, jobs, categories, bookings } });
});