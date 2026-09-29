import { randomUUID } from 'crypto';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import Report from '../models/Report.js';
import { getPlatformSettings } from '../models/Settings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import paginate, { totalPages } from '../utils/paginate.js';
import slugify from '../utils/slugify.js';
import { safeRegex, safeExactRegex } from '../utils/regex.js';
import notificationService from '../services/notificationService.js';
import walletService from '../services/walletService.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const dailySeries = async (Model, { match = {}, days = 30, value = null, dateField = 'createdAt' } = {}) => {
  const start = new Date(startOfToday().getTime() - (days - 1) * DAY_MS);
  const groupId = { $dateToString: { format: '%Y-%m-%d', date: `$${dateField}` } };
  const group = value
    ? { _id: groupId, total: { $sum: `$${value}` } }
    : { _id: groupId, total: { $sum: 1 } };
  const docs = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: start } } },
    { $group: group },
  ]);
  const map = new Map(docs.map((d) => [d._id, d.total]));
  const labels = [];
  const data = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start.getTime() + i * DAY_MS);
    const key = d.toISOString().slice(0, 10);
    labels.push(`${d.getDate()}/${d.getMonth() + 1}`);
    data.push(Number(map.get(key) || 0));
  }
  return { labels, data };
};

const monthlySeries = async (Model, { match = {}, months = 12, value = null, dateField = 'createdAt' } = {}) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const groupId = { $dateToString: { format: '%Y-%m', date: `$${dateField}` } };
  const group = value
    ? { _id: groupId, total: { $sum: `$${value}` } }
    : { _id: groupId, total: { $sum: 1 } };
  const docs = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: start } } },
    { $group: group },
  ]);
  const map = new Map(docs.map((d) => [d._id, d.total]));
  const labels = [];
  const data = [];
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    labels.push(d.toLocaleString('en-IN', { month: 'short' }));
    data.push(Number(map.get(key) || 0));
  }
  return { labels, data };
};

export const getStats = asyncHandler(async (req, res) => {
  const today = startOfToday();
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const yearStart = new Date(today.getFullYear(), 0, 1);

  const [users, workers, employers, jobs, applications, bookings, payments, pendingReports, revenueAgg, coinAgg] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'worker' }),
      User.countDocuments({ role: 'employer' }),
      Job.countDocuments(),
      Application.countDocuments(),
      Booking.countDocuments(),
      Payment.countDocuments(),
      Report.countDocuments({ status: 'open' }),
      Payment.aggregate([
        { $match: { status: 'successful' } },
        { $facet: {
          today: [{ $match: { createdAt: { $gte: today } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          week: [{ $match: { createdAt: { $gte: weekStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          month: [{ $match: { createdAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          year: [{ $match: { createdAt: { $gte: yearStart } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          total: [{ $group: { _id: null, total: { $sum: '$amount' } } }],
        } },
      ]),
      Transaction.aggregate([
        { $facet: {
          purchased: [{ $match: { type: 'PURCHASE', amount: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          earned: [{ $match: { type: { $in: ['EARN', 'REWARD', 'BONUS'] }, amount: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          used: [{ $match: { type: 'USE', amount: { $lt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          refunded: [{ $match: { type: 'REFUND', amount: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          adjustments: [{ $match: { type: 'ADMIN_ADJUSTMENT' } }, { $group: { _id: null, total: { $sum: '$amount' } } }],
          transactions: [{ $count: 'n' }],
        } },
      ]),
    ]);

  const [revenue, coin] = [revenueAgg[0], coinAgg[0]];
  const completedJobs = await Booking.countDocuments({ status: { $in: ['completed', 'verified'] } });
  const activeBookings = await Booking.countDocuments({ status: { $in: ['accepted', 'work_started'] } });
  const activeJobs = await Job.countDocuments({ status: 'approved' });

  res.json({
    stats: {
      users,
      workers,
      employers,
      jobs,
      activeJobs,
      applications,
      bookings,
      activeBookings,
      completedJobs,
      payments,
      pendingReports,
      revenue: revenue?.total?.[0]?.total || 0,
      revenueToday: revenue?.today?.[0]?.total || 0,
      revenueWeek: revenue?.week?.[0]?.total || 0,
      revenueMonth: revenue?.month?.[0]?.total || 0,
      revenueYear: revenue?.year?.[0]?.total || 0,
      totalCoinsPurchased: coin?.purchased?.[0]?.total || 0,
      totalCoinsEarned: coin?.earned?.[0]?.total || 0,
      totalCoinsUsed: Math.abs(coin?.used?.[0]?.total || 0),
      totalCoinsRefunded: coin?.refunded?.[0]?.total || 0,
      totalCoinsAdjustments: Math.abs(coin?.adjustments?.[0]?.total || 0),
      totalCoinTransactions: coin?.transactions?.[0]?.n || 0,
    },
  });
});

export const getCharts = asyncHandler(async (req, res) => {
  const [users, jobs, applications, revenue, coins, revenueMonthly, categories] = await Promise.all([
    dailySeries(User, { days: 30 }),
    dailySeries(Job, { days: 30 }),
    dailySeries(Application, { days: 30 }),
    dailySeries(Payment, { match: { status: 'successful' }, value: 'amount', days: 30 }),
    (async () => {
      const start = new Date(startOfToday().getTime() - 29 * DAY_MS);
      const docs = await Transaction.aggregate([
        { $match: { createdAt: { $gte: start }, amount: { $ne: 0 } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            issued: { $sum: { $cond: [{ $gt: ['$amount', 0] }, '$amount', 0] } },
            used: { $sum: { $cond: [{ $lt: ['$amount', 0] }, { $abs: '$amount' }, 0] } },
          },
        },
      ]);
      const map = new Map(docs.map((d) => [d._id, d]));
      const labels = [];
      const issued = [];
      const used = [];
      for (let i = 0; i < 30; i++) {
        const d = new Date(start.getTime() + i * DAY_MS);
        const key = d.toISOString().slice(0, 10);
        labels.push(`${d.getDate()}/${d.getMonth() + 1}`);
        issued.push(Number(map.get(key)?.issued || 0));
        used.push(Number(map.get(key)?.used || 0));
      }
      return { labels, issued, used };
    })(),
    monthlySeries(Payment, { match: { status: 'successful' }, value: 'amount', months: 12 }),
    (async () => {
      const top = await Job.aggregate([
        { $match: { status: 'approved', category: { $ne: null } } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]);
      const categoryIds = top.map((t) => t._id);
      const cats = await Category.find({ _id: { $in: categoryIds } }).select('name icon').lean();
      const catMap = new Map(cats.map((c) => [String(c._id), c]));
      return top.map((t) => ({
        name: catMap.get(String(t._id))?.name || 'सामान्य',
        icon: catMap.get(String(t._id))?.icon || '🧰',
        count: t.count,
      }));
    })(),
  ]);

  res.json({ charts: { users, jobs, applications, revenue, revenueMonthly, coins, categories } });
});

export const getCoinSummary = asyncHandler(async (req, res) => {
  const [purchased, earned, used, refunded, adjustments, total] = await Promise.all([
    Transaction.aggregate([{ $match: { type: 'PURCHASE', amount: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Transaction.aggregate([{ $match: { type: { $in: ['EARN', 'REWARD', 'BONUS'] }, amount: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Transaction.aggregate([{ $match: { type: 'USE', amount: { $lt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Transaction.aggregate([{ $match: { type: 'REFUND', amount: { $gt: 0 } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Transaction.aggregate([{ $match: { type: 'ADMIN_ADJUSTMENT' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Transaction.countDocuments(),
  ]);
  res.json({
    summary: {
      purchased: purchased[0]?.total || 0,
      earned: earned[0]?.total || 0,
      used: Math.abs(used[0]?.total || 0),
      refunded: refunded[0]?.total || 0,
      adjustments: adjustments[0]?.total || 0,
      total,
    },
  });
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

export const getPopularLocations = asyncHandler(async (req, res) => {
  const jobs = await Job.aggregate([
    { $match: { status: 'approved', location: { $nin: ['', null] } } },
    { $group: { _id: { $toLower: '$location' }, name: { $first: '$location' }, jobCount: { $sum: 1 } } },
    { $sort: { jobCount: -1 } },
  ]);
  const workersByCity = await User.aggregate([
    { $match: { role: 'worker', city: { $nin: ['', null] } } },
    { $group: { _id: { $toLower: '$city' }, city: { $first: '$city' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const workerMap = new Map(workersByCity.map((w) => [w._id, w.count]));
  const locations = jobs.map((j) => ({
    name: j.name,
    jobCount: j.jobCount,
    workerCount: workerMap.get(j._id) || 0,
  }));
  res.json({
    locations,
    workerCities: Object.fromEntries(workersByCity.map((w) => [w.city, w.count])),
    stats: {
      totalJobLocations: locations.length,
      activeCities: workersByCity.length,
    },
  });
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

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate({ path: 'job', populate: [{ path: 'category', select: 'name slug icon' }, { path: 'employer', select: 'name mobile email city' }] })
    .populate('worker', 'name mobile email avatar');
  if (!application) throw new ApiError(404, 'आवेदन नहीं मिला।');
  res.json({ application });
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

export const listPayments = asyncHandler(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (status) query.status = status;
  if (search) {
    const re = safeRegex(search);
    query.$or = [{ receipt: re }, { planName: re }];
  }

  const [payments, total] = await Promise.all([
    Payment.find(query)
      .populate('user', 'name email mobile')
      .populate('coinPackage', 'name coins price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l),
    Payment.countDocuments(query),
  ]);

  res.json({ payments, total, pages: totalPages(total, l), page: p, limit: l });
});

export const listTransactions = asyncHandler(async (req, res) => {
  const { type, status, search, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (type) query.type = type;
  if (status) query.status = status;
  if (search) {
    const re = safeRegex(search);
    const matchedUsers = await User.find({ $or: [{ name: re }, { email: re }, { mobile: re }] }).select('_id').lean();
    const userIds = matchedUsers.map((u) => u._id);
    const ors = [{ uniqueKey: re }, { description: re }];
    if (mongoose.isValidObjectId(search)) ors.push({ refId: search });
    if (userIds.length) ors.push({ user: { $in: userIds } });
    query.$or = ors;
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(query)
      .populate('user', 'name email mobile')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l),
    Transaction.countDocuments(query),
  ]);

  res.json({ transactions, total, pages: totalPages(total, l), page: p, limit: l });
});

// ---------------- Coin packages ----------------

// ---------------- Coin adjustment ----------------

export const adjustCoins = asyncHandler(async (req, res) => {
  const { userId, amount, reason } = req.body;
  const adj = Number(amount);
  if (!userId) throw new ApiError(422, 'userId आवश्यक है।');
  if (!Number.isFinite(adj) || adj === 0 || adj !== Math.floor(adj)) {
    throw new ApiError(422, 'राशि पूर्णांक और शून्य नहीं होनी चाहिए।');
  }
  const target = await User.findById(userId);
  if (!target) throw new ApiError(404, 'उपयोगकर्ता नहीं मिला।');

  const description = (reason && String(reason).trim()) || 'एडमिन समायोजन';
  const uniqueKey = `adm-adjust-${userId}-${Date.now()}-${randomUUID()}`;
  const opts = { type: 'ADMIN_ADJUSTMENT', description, refType: 'user', refId: target._id, uniqueKey };

  const result =
    adj > 0
      ? await walletService.credit(target._id, adj, opts)
      : await walletService.debit(target._id, Math.abs(adj), opts);

  await notificationService.emit(target._id, {
    title: 'RozCoins समायोजन',
    message: `${adj > 0 ? '+' : ''}${adj} RozCoins आपके वॉलेट में ${adj > 0 ? 'जोड़े' : 'काटे'} गए। ${description}`,
    type: 'wallet',
  });

  res.json({ wallet: result.wallet, transaction: result.transaction });
});

// ---------------- Categories ----------------

export const createCategory = asyncHandler(async (req, res) => {
  const { name, icon } = req.body;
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
    slug,
  });

  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'श्रेणी नहीं मिली।');

  const fields = pick(req.body, ['name', 'icon', 'active', 'sortOrder']);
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

// ---------------- Reports ----------------

export const listReports = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = {};
  if (status) query.status = status;

  const [reports, total] = await Promise.all([
    Report.find(query)
      .populate('reporter', 'name email mobile')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(l),
    Report.countDocuments(query),
  ]);

  res.json({ reports, total, pages: totalPages(total, l), page: p, limit: l });
});

export const updateReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'रिपोर्ट नहीं मिली।');

  const fields = pick(req.body, ['status', 'actionNote']);
  if (fields.status && !['open', 'investigated', 'closed'].includes(fields.status)) {
    throw new ApiError(422, 'स्टेटस सही नहीं है।');
  }

  Object.assign(report, fields);
  await report.save();
  res.json({ report });
});

export const broadcastNotify = asyncHandler(async (req, res) => {
  const { title, message, role } = req.body;
  if (!title || !message) {
    throw new ApiError(422, 'title और message आवश्यक हैं।');
  }

  const count = await notificationService.broadcast({
    title,
    message,
    type: 'admin',
    role: role || null,
  });

  res.json({ message: `${count} उपयोगकर्ताओं को सूचना भेजी गई।` });
});

export const getSettings = asyncHandler(async (req, res) => {
  const settings = await getPlatformSettings();
  const json = settings.toObject();
  json.paymentGatewaysConfigured = Boolean(json.razorpayKeyId);
  res.json({ settings: json });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getPlatformSettings();
  const fields = pick(req.body, [
    'jobApprovalRequired',
    'adminApplicationApproval',
    'maxActiveJobs',
    'minWalletToPost',
    'earningRules',
    'platformName',
    'contactEmail',
    'contactPhone',
    'aboutText',
  ]);

  Object.assign(settings, fields);
  await settings.save();

  const json = settings.toObject();
  if (json.razorpayKeySecret) {
    json.razorpayKeySecret = `••••${String(json.razorpayKeySecret).slice(-4)}`;
  }
  res.json({ settings: json });
});