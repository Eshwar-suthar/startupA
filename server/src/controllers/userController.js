import User from '../models/User.js';
import Review from '../models/Review.js';
import Job from '../models/Job.js';
import Booking from '../models/Booking.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import paginate, { totalPages } from '../utils/paginate.js';
import { safeRegex } from '../utils/regex.js';
import { userResponse, workerStatsMap } from '../utils/userResponse.js';

export const listEmployers = asyncHandler(async (req, res) => {
  const users = await User.find({ role: 'employer', status: 'active' }).sort({ createdAt: -1 });
  const ids = users.map((u) => u._id);
  const counts = ids.length
    ? await Job.aggregate([
        { $match: { employer: { $in: ids }, status: 'approved' } },
        { $group: { _id: '$employer', count: { $sum: 1 } } },
      ])
    : [];
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const employers = users.map((u) => ({
    _id: u._id,
    name: u.name,
    companyName: u.companyName || '',
    avatar: u.avatar || '',
    location: u.city || u.village || '',
    jobs: countMap.get(String(u._id)) || 0,
    verified: u.verified,
  }));

  res.json({ employers });
});

export const listWorkers = asyncHandler(async (req, res) => {
  const { search, skill, city, availability, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = { role: 'worker', status: 'active' };
  if (search) {
    const re = safeRegex(search);
    query.$or = [{ name: re }, { skills: re }, { city: re }, { district: re }];
  }
  if (skill) query.skills = { $in: [safeRegex(skill)] };
  if (city) query.city = safeRegex(city);
  if (availability) query.availability = availability;

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(l),
    User.countDocuments(query),
  ]);

  const stats = await workerStatsMap(users.map((u) => u._id));

  const workers = users.map((u) => {
    const s = stats.get(String(u._id)) || { avgRating: 0, reviewCount: 0 };
    return {
      _id: u._id,
      name: u.name,
      avatar: u.avatar || '',
      skills: u.skills || [],
      city: u.city || '',
      district: u.district || '',
      experience: u.experience || '',
      availability: u.availability,
      bio: u.bio || '',
      rating: Math.round(s.avgRating * 10) / 10,
      reviewCount: s.reviewCount,
      verified: u.verified,
    };
  });

  res.json({ workers, total, pages: totalPages(total, l), page: p, limit: l });
});

// A worker's phone number is private until an employer actually books them.
// Any booking between the two of them (not just an active one) unlocks it, so
// the employer can still coordinate about a finished or cancelled job.
const hasBookingWith = async (viewerId, targetId) => {
  if (!viewerId) return false;
  const query = {
    $or: [
      { worker: targetId, employer: viewerId },
      { worker: viewerId, employer: targetId },
    ],
  };
  return Boolean(await Booking.exists(query));
};

export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.status !== 'active') {
    throw new ApiError(404, 'उपयोगकर्ता नहीं मिला।');
  }

  const base = await userResponse(user);
  const recentReviews =
    user.role === 'worker'
      ? await Review.find({ worker: user._id })
          .populate('reviewer', 'name avatar')
          .sort({ createdAt: -1 })
          .limit(3)
      : [];

  // Hide contact details from visitors until there is a real booking between
  // them. The owner and admins always keep full access.
  const isSelf = req.user && String(req.user._id) === String(user._id);
  const isAdmin = req.user && req.user.role === 'admin';
  if (!isSelf && !isAdmin) {
    const booked = await hasBookingWith(req.user?._id, user._id);
    if (!booked) {
      base.mobile = '';
      base.email = '';
    }
  }

  res.json({ user: { ...base, recentReviews } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'companyName', 'village', 'city', 'district', 'skills', 'experience', 'availability', 'bio', 'avatar', 'preferences'];
  const fields = pick(req.body, allowed);

  if (fields.skills && !Array.isArray(fields.skills)) {
    throw new ApiError(422, 'skills एक सूची होनी चाहिए।');
  }
  if (fields.availability && !['available', 'not_available', 'busy'].includes(fields.availability)) {
    throw new ApiError(422, 'availability सही नहीं है।');
  }
  if (fields.preferences !== undefined) {
    if (typeof fields.preferences !== 'object' || Array.isArray(fields.preferences)) {
      throw new ApiError(422, 'preferences सही नहीं हैं।');
    }
    const current = req.user.preferences?.toObject?.() || req.user.preferences || {};
    const next = { ...current };
    if (typeof fields.preferences.notifyEmail === 'boolean') next.notifyEmail = fields.preferences.notifyEmail;
    if (typeof fields.preferences.notifySms === 'boolean') next.notifySms = fields.preferences.notifySms;
    fields.preferences = next;
  }

  Object.assign(req.user, fields);
  await req.user.save();

  res.json({ user: await userResponse(req.user) });
});