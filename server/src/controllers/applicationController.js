import Application from '../models/Application.js';
import Booking from '../models/Booking.js';
import { getPlatformSettings } from '../models/Settings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import notificationService from '../services/notificationService.js';
import walletService from '../services/walletService.js';

const ensureBooking = async (application) => {
  if (!application.job) throw new ApiError(400, 'आवेदन का काम नहीं मिला।');
  const existing = await Booking.findOne({ application: application._id });
  if (existing) return existing;

  const schedule = notificationService.splitSchedule(application.job.startTime);
  const booking = await Booking.create({
    job: String(application.job._id || application.job),
    application: application._id,
    worker: application.worker,
    employer: application.job.employer,
    price: application.job.price,
    date: schedule.date,
    startTime: schedule.startTime,
    location: application.job.location || '',
    status: 'pending',
  });

  // The booking is the thing the worker must act on, so it gets its own
  // 'New Booking Request' notification carrying the full booking details.
  const employer = application.job.employer;
  await notificationService.notifyNewBookingRequest({
    booking,
    employerName: employer?.name,
    jobTitle: application.job.title,
    date: booking.date,
    startTime: booking.startTime,
    price: booking.price,
    location: booking.location,
    note: application.note || '',
  });

  return booking;
};

const refundApplicationCoins = (application) =>
  walletService.refundApplyCoins(application.job?._id || application.job, application.worker);

const notifyWorker = (application, message) =>
  notificationService.emit(application.worker, {
    title: 'आवेदन स्थिति',
    message: `जॉब "${application.job?.title || ''}" के लिए ${message}`,
    type: 'application',
  });

const populateApp = (query) =>
  query.populate({
    path: 'job',
    populate: [
      { path: 'category', select: 'name slug icon' },
      { path: 'employer', select: 'name mobile email' },
    ],
  });

export const myApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ worker: req.user._id })
    .populate({
      path: 'job',
      populate: [
        { path: 'category', select: 'name slug icon' },
        { path: 'employer', select: 'name mobile avatar city' },
      ],
    })
    .sort({ appliedAt: -1 });

  const result = applications.map((a) => ({
    ...a.toObject(),
    jobStatus: a.status,
    id: a._id,
  }));

  res.json({ applications: result });
});

export const updateApplication = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected', 'cancelled'].includes(status)) {
    throw new ApiError(422, 'स्टेटस accepted, rejected या cancelled में से होना चाहिए।');
  }

  const application = await populateApp(Application.findById(req.params.id));
  if (!application) throw new ApiError(404, 'आवेदन नहीं मिला।');

  const isOwner = String(application.job?.employer?._id || application.job?.employer || application.job) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  const isWorker = String(application.worker) === String(req.user._id);
  if (!isOwner && !isAdmin && !isWorker) {
    throw new ApiError(403, 'आपके पास यह आवेदन बदलने की अनुमति नहीं है।');
  }

  if (status === 'accepted' || status === 'rejected') {
    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'केवल नियोक्ता/एडमिन ही आवेदन पर निर्णय ले सकते हैं।');
    }
    if (!['pending', 'pending_admin_approval'].includes(application.status)) {
      throw new ApiError(400, 'इस स्थिति में आवेदन पर निर्णय नहीं लिया जा सकता।');
    }
    if (application.status === 'pending_admin_approval' && !isAdmin) {
      throw new ApiError(403, 'इस आवेदन के लिए एडमिन अनुमोदन आवश्यक है।');
    }

    if (status === 'accepted') {
      const settings = await getPlatformSettings();
      if (!isAdmin && settings.adminApplicationApproval) {
        application.status = 'pending_admin_approval';
      } else {
        application.status = 'accepted';
        await ensureBooking(application);
      }
      await notifyWorker(application, 'आपका आवेदन स्वीकृत कर लिया गया है।');
    } else {
      application.status = 'rejected';
      await refundApplicationCoins(application);
      await notifyWorker(application, 'आपका आवेदन अस्वीकार कर दिया गया है।');
    }
  } else if (status === 'cancelled') {
    const allowed =
      isWorker ? application.status === 'pending' : ['pending', 'pending_admin_approval', 'accepted'].includes(application.status);
    if (!allowed) {
      throw new ApiError(400, 'इस स्थिति में आवेदन रद्द नहीं किया जा सकता।');
    }
    application.status = 'cancelled';
    await refundApplicationCoins(application);
    await notifyWorker(application, 'आवेदन रद्द कर दिया गया है।');
  }

  await application.save();
  res.json({ application });
});

export const moderateApplication = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    throw new ApiError(422, 'स्टेटस accepted या rejected में से होना चाहिए।');
  }

  const application = await populateApp(Application.findById(req.params.id));
  if (!application) throw new ApiError(404, 'आवेदन नहीं मिला।');

  if (!['pending', 'pending_admin_approval'].includes(application.status)) {
    throw new ApiError(400, 'इस स्थिति में एडमिन कार्रवाई संभव नहीं है।');
  }

  if (status === 'accepted') {
    application.status = 'accepted';
    await ensureBooking(application);
    await notifyWorker(application, 'एडमिन ने आपका आवेदन स्वीकृत कर लिया है।');
  } else {
    application.status = 'rejected';
    await refundApplicationCoins(application);
    await notifyWorker(application, 'एडमिन ने आपका आवेदन अस्वीकार कर दिया है।');
  }

  await application.save();
  res.json({ application });
});