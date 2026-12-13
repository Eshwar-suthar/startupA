import mongoose from 'mongoose';
import Job from '../models/Job.js';
import Category from '../models/Category.js';
import Application from '../models/Application.js';
import Booking from '../models/Booking.js';
import { getPlatformSettings } from '../models/Settings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import paginate, { totalPages } from '../utils/paginate.js';
import slugify from '../utils/slugify.js';
import { safeRegex, safeExactRegex } from '../utils/regex.js';
import { workerStatsMap } from '../utils/userResponse.js';
import notificationService from '../services/notificationService.js';
import walletService from '../services/walletService.js';

const resolveCategory = async (category) => {
  // Every job must belong to a real category. Reject blanks and non-strings up
  // front, otherwise `String(null)`/`String(false)` would silently create
  // junk categories literally named "null" or "false".
  if (typeof category !== 'string' || !category.trim()) {
    throw new ApiError(422, 'श्रेणी चुनना आवश्यक है।');
  }
  const value = category.trim();
  if (mongoose.isValidObjectId(value)) {
    const cat = await Category.findById(value);
    if (cat) return cat;
    throw new ApiError(404, 'श्रेणी नहीं मिली।');
  }
  const slug = slugify(value);
  let cat = slug ? await Category.findOne({ slug }) : null;
  if (!cat) cat = await Category.findOne({ name: safeExactRegex(value) });
  if (!cat) {
    if (!slug) {
      throw new ApiError(422, 'श्रेणी के नाम में कम से कम एक अक्षर या अंक होना चाहिए।');
    }
    cat = await Category.create({ name: value, slug });
  }
  return cat;
};

const populateJob = (query) =>
  query
    .populate('employer', 'name mobile avatar city')
    .populate('category', 'name slug icon');

export const listJobs = asyncHandler(async (req, res) => {
  const { search, category, location, skill, employer, page, limit } = req.query;
  const { page: p, limit: l, skip } = paginate({ page, limit });

  const query = { status: 'approved' };
  if (search) {
    const re = safeRegex(search);
    query.$or = [{ title: re }, { skill: re }, { location: re }];
  }
  if (employer && mongoose.isValidObjectId(employer)) query.employer = employer;
  if (category) {
    let catId = null;
    if (mongoose.isValidObjectId(category)) {
      const found = await Category.findById(category).select('_id');
      if (found) catId = found._id;
    }
    if (!catId) {
      const found = await Category.findOne({ slug: slugify(category) }).select('_id');
      if (found) catId = found._id;
    }
    if (!catId) {
      return res.json({ jobs: [], total: 0, pages: 1, page: p, limit: l });
    }
    query.category = catId;
  }
  if (location) query.location = safeRegex(location);
  if (skill) query.skill = safeRegex(skill);

  const [jobs, total] = await Promise.all([
    populateJob(Job.find(query).sort({ createdAt: -1 }).skip(skip).limit(l)),
    Job.countDocuments(query),
  ]);

  res.json({ jobs, total, pages: totalPages(total, l), page: p, limit: l });
});

export const createJob = asyncHandler(async (req, res) => {
  const { title, description, category, price, location, skill, unit, requirements, startTime } = req.body;

  if (!title || !category || price === undefined || !location) {
    throw new ApiError(422, 'title, category, price और location आवश्यक हैं।');
  }

  const cat = await resolveCategory(category);
  const settings = await getPlatformSettings();
  const status = settings.jobApprovalRequired ? 'pending' : 'approved';

  const priceNum = Number(price);
  if (!Number.isFinite(priceNum) || priceNum < 0) {
    throw new ApiError(422, 'कीमत एक सही संख्या होनी चाहिए।');
  }

  const job = await Job.create({
    title: title.trim(),
    description: description || '',
    category: cat._id,
    price: priceNum,
    location,
    skill: skill || '',
    unit: unit || '',
    requirements: Array.isArray(requirements)
      ? requirements.map((r) => String(r).trim()).filter(Boolean)
      : [],
    startTime: startTime ? new Date(startTime) : null,
    status,
    employer: req.user._id,
  });

  const created = await populateJob(Job.findById(job._id));
  res.status(201).json({ job: created });
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('employer')
    .populate('category');
  if (!job) {
    throw new ApiError(404, 'जॉब नहीं मिली।');
  }
  const isOwnerOrAdmin =
    req.user &&
    (String(req.user._id) === String(job.employer?._id || job.employer) || req.user.role === 'admin');
  if (job.status !== 'approved' && !isOwnerOrAdmin) {
    throw new ApiError(404, 'जॉब नहीं मिली।');
  }

  let hasApplied = false;
  if (req.user && req.user.role === 'worker') {
    hasApplied = Boolean(await Application.exists({ job: job._id, worker: req.user._id }));
  }

  res.json({ job, hasApplied });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'जॉब नहीं मिली।');

  const isOwner = String(job.employer) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'आपके पास यह जॉब बदलने की अनुमति नहीं है।');
  }

  const { title, description, category, price, location, skill, unit, requirements, startTime, status, featured } = req.body;
  const updates = {};

  if (title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) {
      throw new ApiError(422, 'जॉब का शीर्षक आवश्यक है।');
    }
    updates.title = title.trim();
  }
  if (description !== undefined) updates.description = String(description ?? '');
  if (price !== undefined) {
    const p = Number(price);
    if (!Number.isFinite(p) || p < 0) {
      throw new ApiError(422, 'कीमत एक सही संख्या होनी चाहिए।');
    }
    updates.price = p;
  }
  if (location !== undefined) updates.location = String(location ?? '');
  if (skill !== undefined) updates.skill = String(skill ?? '');
  if (unit !== undefined) updates.unit = String(unit ?? '').trim();
  if (requirements !== undefined) {
    updates.requirements = Array.isArray(requirements)
      ? requirements.map((r) => String(r).trim()).filter(Boolean)
      : [];
  }
  if (startTime !== undefined) {
    if (startTime === null || startTime === '') {
      updates.startTime = null;
    } else {
      const d = new Date(startTime);
      if (Number.isNaN(d.getTime())) {
        throw new ApiError(422, 'तारीख/समय सही नहीं है।');
      }
      updates.startTime = d;
    }
  }
  if (category !== undefined) {
    const cat = await resolveCategory(category);
    updates.category = cat._id;
  }

  if (status !== undefined) {
    if (isAdmin) {
      if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
        throw new ApiError(422, 'स्टेटस सही नहीं है।');
      }
      updates.status = status;
    } else {
      if (!['pending', 'approved', 'rejected'].includes(job.status)) {
        throw new ApiError(400, 'इस स्थिति से स्टेटस नहीं बदला जा सकता।');
      }
      // Employers may withdraw (rejected) or re-list (approved) their own job,
      // but must never be able to approve a job that is awaiting admin review.
      if (status === 'approved' && job.status === 'pending') {
        throw new ApiError(403, 'इस जॉब को स्वीकृत करने के लिए एडमिन अनुमोदन आवश्यक है।');
      }
      if (!['approved', 'rejected'].includes(status)) {
        throw new ApiError(400, 'आप इस स्टेटस को नहीं लगा सकते।');
      }
      updates.status = status;
    }
  }

  if (featured !== undefined) {
    if (!isAdmin) {
      throw new ApiError(403, 'केवल व्यवस्थापक featured सेट कर सकता है।');
    }
    updates.featured = Boolean(featured);
  }

  Object.assign(job, updates);
  await job.save();

  const updated = await populateJob(Job.findById(job._id));
  res.json({ job: updated });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'जॉब नहीं मिली।');

  const isOwner = String(job.employer) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'आपके पास यह जॉब हटाने की अनुमति नहीं है।');
  }

  const applications = await Application.find({ job: job._id }).select('_id worker');
  const appIds = applications.map((a) => a._id);

  // Applicants paid a coin to apply — give it back before the record disappears.
  for (const app of applications) {
    try {
      await walletService.refundApplyCoins(job._id, app.worker);
    } catch (err) {
      console.error(`[jobs] refund failed for application ${app._id}: ${err.message}`);
    }
  }

  await Booking.deleteMany({ $or: [{ job: job._id }, { application: { $in: appIds } }] });
  await Application.deleteMany({ job: job._id });
  await job.deleteOne();

  res.json({ message: 'Job deleted' });
});

export const myJobs = asyncHandler(async (req, res) => {
  const jobs = await populateJob(
    Job.find({ employer: req.user._id }).sort({ createdAt: -1 })
  );
  res.json({ jobs });
});

// A transaction is only usable when the deployment really supports it. A
// standalone mongod — the default local dev setup — does not, and must fall
// back to the compensating path instead of failing the whole request.
const TXN_UNSUPPORTED =
  /Transaction numbers are only allowed|replica set member or mongos|Transactions are not supported/i;

let txSupported;
const supportsTransactions = async () => {
  if (txSupported !== undefined) return txSupported;
  let session;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    // A real read is required for the probe: startTransaction() is a
    // client-side no-op, so an empty commit can succeed on a standalone mongod
    // even though any actual transaction would fail.
    await mongoose.connection.db.collection('__txn_probe__').findOne({}, { session });
    await session.commitTransaction();
    txSupported = true;
  } catch {
    txSupported = false;
  } finally {
    session?.endSession();
  }
  return txSupported;
};

export const applyJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'जॉब नहीं मिली।');
  if (job.status !== 'approved') {
    throw new ApiError(400, 'यह जॉब अभी श्रमिकों के लिए उपलब्ध नहीं है।');
  }
  if (String(job.employer) === String(req.user._id)) {
    throw new ApiError(400, 'आप अपनी ही जॉब पर आवेदन नहीं कर सकते।');
  }

  const existing = await Application.findOne({ job: job._id, worker: req.user._id });
  if (existing) {
    throw new ApiError(409, 'आप पहले ही इस जॉब पर apply कर चुके हैं');
  }

  const settings = await getPlatformSettings();
  const applyCost = Number(settings.appliedCoinCost) || 0;

  const applyUniqueKey = `apply-${String(job._id)}-${String(req.user._id)}`;

  const createApplication = (session) =>
    session
      ? Application.create(
          [
            {
              job: job._id,
              worker: req.user._id,
              note: req.body.note || '',
              appliedAt: new Date(),
            },
          ],
          { session }
        ).then((docs) => docs[0])
      : Application.create({
          job: job._id,
          worker: req.user._id,
          note: req.body.note || '',
          appliedAt: new Date(),
        });

  const debitOpts = (session) => ({
    type: 'USE',
    description: `जॉब "${job.title}" पर आवेदन`,
    refType: 'application',
    refId: job._id,
    uniqueKey: applyUniqueKey,
    ...(session ? { session } : {}),
  });

  // Fallback for deployments without transaction support. If the application
  // cannot be created after the coins were taken, they are returned so a failed
  // apply never costs the worker.
  const applyWithoutTransaction = async () => {
    if (applyCost <= 0) return createApplication();
    let debited = false;
    try {
      await walletService.debit(req.user._id, applyCost, debitOpts());
      debited = true;
      return await createApplication();
    } catch (err) {
      if (debited) {
        await walletService
          .credit(req.user._id, applyCost, {
            type: 'REFUND',
            description: `आवेदन रद्द होने पर RozCoins वापस`,
            refType: 'application',
            refId: job._id,
            uniqueKey: `apply-rollback-${String(job._id)}-${String(req.user._id)}`,
          })
          .catch((e) => console.error(`[jobs] apply rollback failed: ${e.message}`));
      }
      throw err;
    }
  };

  let application;
  if (applyCost > 0 && (await supportsTransactions())) {
    let session;
    try {
      session = await mongoose.startSession();
      session.startTransaction();
      await walletService.debit(req.user._id, applyCost, debitOpts(session));
      application = await createApplication(session);
      await session.commitTransaction();
    } catch (err) {
      await session?.abortTransaction().catch(() => {});
      if (!TXN_UNSUPPORTED.test(err?.message || '')) throw err;
      // Transactions are not really available here — remember that and use the
      // compensating path rather than returning a 500.
      txSupported = false;
      application = null;
    } finally {
      session?.endSession();
    }
  }

  if (!application) application = await applyWithoutTransaction();

  await notificationService.emit(job.employer, {
    title: 'नया आवेदन',
    message: `${req.user.name} ने आपकी जॉब "${job.title}" पर आवेदन किया है।`,
    type: 'application',
  });

  const created = await Application.findById(application._id).populate('job');
  res.status(201).json({ application: created });
});

export const getJobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'जॉब नहीं मिली।');

  const isOwner = String(job.employer) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'आपके पास यह देखने की अनुमति नहीं है।');
  }

  const applications = await Application.find({ job: job._id })
    .populate('worker', 'name avatar city skills experience bio')
    .sort({ appliedAt: -1 });

  const stats = await workerStatsMap(applications.map((a) => a.worker?._id));

  const result = applications.map((a) => ({
    _id: a._id,
    job: a.job,
    status: a.status,
    note: a.note,
    appliedAt: a.appliedAt,
    createdAt: a.createdAt,
    worker: a.worker
      ? {
          _id: a.worker._id,
          name: a.worker.name,
          avatar: a.worker.avatar || '',
          city: a.worker.city || '',
          skills: a.worker.skills || [],
          experience: a.worker.experience || '',
          rating: Math.round((stats.get(String(a.worker._id))?.avgRating || 0) * 10) / 10,
          reviewCount: stats.get(String(a.worker._id))?.reviewCount || 0,
        }
      : null,
  }));

  res.json({ applications: result });
});