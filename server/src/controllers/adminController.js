import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Booking from '../models/Booking.js';
import Category from '../models/Category.js';
import { getPlatformSettings } from '../models/Settings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import paginate, { totalPages } from '../utils/paginate.js';
import slugify from '../utils/slugify.js';
import { safeRegex, safeExactRegex } from '../utils/regex.js';

export const getStats = asyncHandler(async (req, res) => {
  const [users, workers, employers, jobs, bookings] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'worker' }),
    User.countDocuments({ role: 'employer' }),
    Job.countDocuments(),
    Booking.countDocuments(),
  ]);

  res.json({ stats: { users, workers, employers, jobs, bookings } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { role, status, search, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (role) query.role = role;
  if (status) query.status = status;
  if (search) {
    const re = safeRegex(search);
    query.$or = [{ name: re }, { email: re }, { mobile: re }];
  }

  const [users, total] = await Promise.all([
    User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(l),
    User.countDocuments(query),
  ]);

  res.json({ users, total, pages: totalPages(total, l), page: p, limit: l });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'उपयोगकर्ता नहीं मिला।');

  if (String(user._id) === String(req.user._id) && req.body.status && req.body.status !== 'active') {
    throw new ApiError(400, 'आप स्वयं के खाते को निष्क्रिय नहीं कर सकते।');
  }

  const fields = pick(req.body, ['status', 'role', 'verified', 'isVerified']);
  if (fields.isVerified !== undefined) fields.verified = Boolean(fields.isVerified);
  delete fields.isVerified;
  if (fields.role && !['worker', 'employer', 'admin'].includes(fields.role)) {
    throw new ApiError(422, 'भूमिका सही नहीं है।');
  }
  if (fields.status && !['active', 'suspended', 'banned'].includes(fields.status)) {
    throw new ApiError(422, 'स्थिति सही नहीं है।');
  }

  Object.assign(user, fields);
  await user.save();
  res.json({ user: user.toJSON() });
});

export const listJobs = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (status) query.status = status;
  if (search) {
    const re = safeRegex(search);
    query.$or = [{ title: re }, { location: re }, { skill: re }];
  }

  const [jobs, total] = await Promise.all([
    Job.find(query)
      .populate('employer', 'name mobile email')
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l),
    Job.countDocuments(query),
  ]);

  res.json({ jobs, total, pages: totalPages(total, l), page: p, limit: l });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'जॉब नहीं मिली।');

  const fields = pick(req.body, ['status', 'featured']);
  if (fields.status && !['pending', 'approved', 'rejected', 'suspended'].includes(fields.status)) {
    throw new ApiError(422, 'स्टेटस सही नहीं है।');
  }

  Object.assign(job, fields);
  await job.save();
  res.json({ job });
});

export const listApplications = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (status) query.status = status;
  if (search) {
    // `job` is a ref, not an embedded document — filter through the Job collection.
    const re = safeRegex(search);
    const matchedJobs = await Job.find({ $or: [{ title: re }, { location: re }] })
      .select('_id')
      .lean();
    const jobIds = matchedJobs.map((j) => j._id);
    const ors = [{ note: re }];
    query.$or = jobIds.length ? [...ors, { job: { $in: jobIds } }] : ors;
  }

  const [applications, total] = await Promise.all([
    Application.find(query)
      .populate({ path: 'job', populate: { path: 'employer', select: 'name mobile' }, select: 'title price location employer' })
      .populate('worker', 'name mobile avatar email')
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(l),
    Application.countDocuments(query),
  ]);

  res.json({ applications, total, pages: totalPages(total, l), page: p, limit: l });
});

export const listBookings = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (status) query.status = status;

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate('job', 'title price location')
      .populate('worker', 'name mobile avatar')
      .populate('employer', 'name mobile avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l),
    Booking.countDocuments(query),
  ]);

  res.json({ bookings, total, pages: totalPages(total, l), page: p, limit: l });
});

// ---------------- Categories ----------------

export const listCategories = asyncHandler(async (req, res) => {
  const { active, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });
  const query = {};

  if (active === 'true' || active === 'false') {
    query.active = active === 'true';
  }

  const [categories, total] = await Promise.all([
    Category.find(query).sort({ sortOrder: 1, name: 1 }).skip(skip).limit(l).lean(),
    Category.countDocuments(query),
  ]);
  const counts = categories.length
    ? await Job.aggregate([
        { $match: { category: { $in: categories.map((category) => category._id) } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ])
    : [];
  const countByCategory = new Map(counts.map((item) => [String(item._id), item.count]));

  res.json({
    categories: categories.map((category) => ({
      ...category,
      jobsCount: countByCategory.get(String(category._id)) || 0,
    })),
    total,
    pages: totalPages(total, l),
    page: p,
    limit: l,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, icon, description } = req.body;
  if (!name || !String(name).trim()) {
    throw new ApiError(422, 'श्रेणी का नाम आवश्यक है।');
  }

  const existing = await Category.findOne({ name: safeExactRegex(String(name).trim()) });
  if (existing) throw new ApiError(409, 'यह श्रेणी पहले से मौजूद है।');

  const slug = slugify(name);
  if (!slug) {
    throw new ApiError(422, 'श्रेणी के नाम में कम से कम एक अक्षर या अंक होना चाहिए।');
  }

  const category = await Category.create({
    name: String(name).trim(),
    icon: icon || '',
    description: description || '',
    slug,
  });

  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'श्रेणी नहीं मिली।');

  const fields = pick(req.body, ['name', 'description', 'icon', 'active', 'sortOrder']);
  if (fields.name) {
    fields.name = String(fields.name).trim();
    const slug = slugify(fields.name);
    if (!slug) {
      throw new ApiError(422, 'श्रेणी के नाम में कम से कम एक अक्षर या अंक होना चाहिए।');
    }
    fields.slug = slug;
  }

  Object.assign(category, fields);
  await category.save();
  res.json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'श्रेणी नहीं मिली।');
  await category.deleteOne();
  res.json({ message: 'श्रेणी हटा दी गई।' });
});

// ---------------- Settings ----------------

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await getPlatformSettings();
  res.json({ settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getPlatformSettings();
  const fields = pick(req.body, [
    'jobApprovalRequired',
    'adminApplicationApproval',
    'platformName',
    'contactEmail',
    'contactPhone',
    'aboutText',
  ]);

  const rewardCoins = req.body?.earningRules?.coinsPerVerifiedBooking;
  if (rewardCoins !== undefined) {
    const value = Number(rewardCoins);
    if (!Number.isFinite(value) || value < 0) {
      throw new ApiError(422, 'रिवॉर्ड सिक्के सही नहीं हैं।');
    }
    settings.earningRules.coinsPerVerifiedBooking = value;
  }

  Object.assign(settings, fields);
  await settings.save();

  res.json({ settings });
});
