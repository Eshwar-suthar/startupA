import mongoose from 'mongoose';
import Review from '../models/Review.js';

export const workerStats = async (userId) => {
  const match = { worker: new mongoose.Types.ObjectId(String(userId)) };
  const [stats] = await Review.aggregate([
    { $match: match },
    { $group: { _id: '$worker', avgRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);
  return {
    rating: stats ? Math.round(stats.avgRating * 10) / 10 : 0,
    reviewCount: stats ? stats.reviewCount : 0,
  };
};

export const workerStatsMap = async (userIds) => {
  const ids = [...new Set(userIds.map((id) => String(id)).filter(Boolean))];
  if (ids.length === 0) return new Map();
  const rows = await Review.aggregate([
    { $match: { worker: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) } } },
    { $group: { _id: '$worker', avgRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row]));
};

export const userResponse = async (user) => {
  const stats = await workerStats(user._id);
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    status: user.status,
    avatar: user.avatar || '',
    skills: user.skills || [],
    rating: stats.rating,
    reviewCount: stats.reviewCount,
    village: user.village || '',
    city: user.city || '',
    district: user.district || '',
    experience: user.experience || '',
    availability: user.availability,
    bio: user.bio || '',
    preferences: {
      notifyEmail: user.preferences?.notifyEmail !== false,
      notifySms: user.preferences?.notifySms !== false,
    },
    verified: user.verified,
    createdAt: user.createdAt,
  };
};