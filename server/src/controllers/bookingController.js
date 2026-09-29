import Booking from '../models/Booking.js';
import Application from '../models/Application.js';
import User from '../models/User.js';
import Job from '../models/Job.js';
import { getPlatformSettings } from '../models/Settings.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import walletService from '../services/walletService.js';
import notificationService from '../services/notificationService.js';

const populateBooking = (query) =>
  query
    .populate({ path: 'job', populate: { path: 'category', select: 'name icon' } })
    .populate('worker', 'name avatar mobile city skills')
    .populate('employer', 'name avatar mobile city');

const ACTIVE_STATUSES = ['pending', 'accepted', 'work_started'];

// Guards against double-booking the same pair of people: once per application,
// and only one active booking per employer+worker(+job) pair.
const assertNoDuplicateBooking = async ({ employer, worker, job = null, application = null }) => {
  if (application) {
    const existing = await Booking.findOne({ application });
    if (existing) {
      throw new ApiError(409, 'इस आवेदन के लिए बुकिंग पहले से मौजूद है।');
    }
    return;
  }

  const query = {
    employer,
    worker,
    status: { $in: ACTIVE_STATUSES },
  };
  if (job) query.job = job;

  const existing = await Booking.findOne(query);
  if (existing) {
    throw new ApiError(
      409,
      job
        ? 'इस मज़दूर के लिए इस काम की सक्रिय बुकिंग पहले से है।'
        : 'इस मज़दूर के लिए एक सक्रिय बुकिंग पहले से मौजूद है।'
    );
  }
};

export const createBooking = asyncHandler(async (req, res) => {
  const { applicationId, workerId, jobId, date, startTime, price, location, note, amount } = req.body;

  if (req.user.role !== 'employer') {
    throw new ApiError(403, 'केवल नियोक्ता ही बुकिंग बना सकता है।');
  }

  if (!applicationId && !workerId) {
    throw new ApiError(422, 'applicationId या workerId देना आवश्यक है।');
  }

  if (applicationId) {
    const application = await Application.findById(applicationId).populate('job');
    if (!application) throw new ApiError(404, 'आवेदन नहीं मिला।');

    const isOwner =
      String(application.job?.employer || application.job) === String(req.user._id);
    if (!isOwner) {
      throw new ApiError(403, 'केवल जॉब के नियोक्ता ही बुकिंग बना सकते हैं।');
    }
    if (application.status !== 'accepted') {
      throw new ApiError(400, 'केवल स्वीकृत आवेदन के लिए बुकिंग बनाई जा सकती है।');
    }

    await assertNoDuplicateBooking({
      employer: req.user._id,
      worker: application.worker,
      job: application.job._id || application.job,
      application: application._id,
    });

    // The accepted application already fixes the price, but the employer may
    // still pin down the exact date, time, place and instructions.
    const jobSchedule = notificationService.splitSchedule(application.job.startTime);
    const bookedPrice = Number(price ?? amount) > 0 ? Number(price ?? amount) : application.job.price;

    const booking = await Booking.create({
      job: String(application.job._id || application.job),
      application: application._id,
      worker: application.worker,
      employer: req.user._id,
      price: bookedPrice,
      date: date || jobSchedule.date,
      startTime: startTime || jobSchedule.startTime,
      location: location || application.job.location || '',
      note: note || '',
      status: 'pending',
    });

    await notificationService.notifyNewBookingRequest({
      booking,
      employerName: req.user.name,
      jobTitle: application.job.title,
      date: booking.date,
      startTime: booking.startTime,
      price: booking.price,
      location: booking.location,
      note: application.note || '',
    });

    const created = await populateBooking(Booking.findById(booking._id));
    return res.status(201).json({ booking: created });
  }

  const worker = await User.findById(workerId);
  if (!worker || worker.role !== 'worker') {
    throw new ApiError(404, 'वैध मज़दूर नहीं मिला।');
  }
  if (String(worker._id) === String(req.user._id)) {
    throw new ApiError(400, 'आप खुद को बुक नहीं कर सकते।');
  }

  let job = null;
  if (jobId) {
    job = await Job.findById(jobId);
    if (!job) throw new ApiError(404, 'काम नहीं मिला।');
    if (String(job.employer) !== String(req.user._id)) {
      throw new ApiError(403, 'यह काम आपने पोस्ट नहीं किया है।');
    }
  }

  const finalPrice = Number(price ?? amount ?? job?.price ?? 0);
  if (!finalPrice || finalPrice < 1) {
    throw new ApiError(422, 'वैध कीमत (₹) दर्ज करें।');
  }

  await assertNoDuplicateBooking({
    employer: req.user._id,
    worker: worker._id,
    job: job?._id || null,
  });

  // Fall back to the job's own schedule so an employer only types what the job
  // does not already define.
  const jobSchedule = notificationService.splitSchedule(job?.startTime);

  const booking = await Booking.create({
    job: job?._id || null,
    application: null,
    worker: worker._id,
    employer: req.user._id,
    price: finalPrice,
    date: date || jobSchedule.date,
    startTime: startTime || jobSchedule.startTime,
    location: location || job?.location || worker.city || '',
    note: note || '',
    status: 'pending',
  });

  await notificationService.notifyNewBookingRequest({
    booking,
    employerName: req.user.name,
    jobTitle: job?.title || '',
    date: booking.date,
    startTime: booking.startTime,
    price: booking.price,
    location: booking.location,
    note: booking.note,
  });

  const created = await populateBooking(Booking.findById(booking._id));
  res.status(201).json({ booking: created });
});

export const myBookings = asyncHandler(async (req, res) => {
  let query;
  if (req.user.role === 'worker') query = { worker: req.user._id };
  else if (req.user.role === 'employer') query = { employer: req.user._id };
  else if (req.user.role === 'admin') query = {};
  else throw new ApiError(403, 'आपके पास बुकिंग देखने की अनुमति नहीं है।');

  const bookings = await populateBooking(
    Booking.find(query).sort({ createdAt: -1 })
  );
  res.json({ bookings });
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await populateBooking(Booking.findById(req.params.id));
  if (!booking) throw new ApiError(404, 'बुकिंग नहीं मिली।');

  const isParticipant =
    String(booking.worker?._id || booking.worker) === String(req.user._id) ||
    String(booking.employer?._id || booking.employer) === String(req.user._id);
  if (!isParticipant && req.user.role !== 'admin') {
    throw new ApiError(403, 'आपके पास यह बुकिंग देखने की अनुमति नहीं है।');
  }

  res.json({ booking });
});

export const updateBooking = asyncHandler(async (req, res) => {
  const { action } = req.body;

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'बुकिंग नहीं मिली।');

  const isWorker = String(booking.worker) === String(req.user._id);
  const isEmployer = String(booking.employer) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  switch (action) {
    case 'accept': {
      if (!isWorker) {
        throw new ApiError(403, 'केवल मज़दूर ही बुकिंग स्वीकार कर सकता है।');
      }
      if (booking.status !== 'pending') {
        throw new ApiError(400, 'बुकिंग pending स्थिति में ही स्वीकार की जा सकती है।');
      }
      booking.status = 'accepted';
      await notificationService.emit(booking.employer, {
        title: 'बुकिंग स्वीकृत',
        message: 'मज़दूर ने आपकी बुकिंग स्वीकार कर ली है।',
        type: 'booking',
        booking: booking._id,
      });
      break;
    }
    case 'reject': {
      if (!isWorker) {
        throw new ApiError(403, 'केवल मज़दूर ही बुकिंग अस्वीकार कर सकता है।');
      }
      if (booking.status !== 'pending') {
        throw new ApiError(400, 'बुकिंग pending स्थिति में ही अस्वीकार की जा सकती है।');
      }
      booking.status = 'rejected';
      await notificationService.emit(booking.employer, {
        title: 'बुकिंग अस्वीकृत',
        message: 'मज़दूर ने आपकी बुकिंग अस्वीकार कर दी है।',
        type: 'booking',
        booking: booking._id,
      });
      break;
    }
    case 'start': {
      if (!isWorker) {
        throw new ApiError(403, 'केवल श्रमिक ही कार्य शुरू कर सकता है।');
      }
      if (booking.status !== 'accepted') {
        throw new ApiError(400, 'स्वीकृत बुकिंग ही शुरू की जा सकती है।');
      }
      booking.status = 'work_started';
      booking.workStartedAt = new Date();
      await notificationService.emit(booking.employer, {
        title: 'कार्य शुरू',
        message: 'श्रमिक ने काम शुरू कर दिया है।',
        type: 'booking',
        booking: booking._id,
      });
      break;
    }
    case 'complete': {
      if (!isWorker) {
        throw new ApiError(403, 'केवल श्रमिक ही कार्य पूर्ण कर सकता है।');
      }
      if (booking.status !== 'work_started') {
        throw new ApiError(400, 'कार्य शुरू होने के बाद ही पूर्ण किया जा सकता है।');
      }
      booking.status = 'completed';
      booking.completedAt = new Date();
      await notificationService.emit(booking.employer, {
        title: 'कार्य पूर्ण — कृपया सत्यापित करें',
        message: 'श्रमिक ने काम पूरा कर दिया है। कृपया काम verify करें।',
        type: 'booking',
        booking: booking._id,
      });
      break;
    }
    case 'verify': {
      if (!isEmployer && !isAdmin) {
        throw new ApiError(403, 'केवल नियोक्ता या व्यवस्थापक ही बुकिंग सत्यापित कर सकता है।');
      }
      if (booking.rewarded) {
        const existing = await populateBooking(Booking.findById(booking._id));
        return res.json({ booking: existing });
      }
      if (booking.status !== 'completed') {
        throw new ApiError(400, 'कार्य पूर्ण होने के बाद ही सत्यापन हो सकता है।');
      }

      const settings = await getPlatformSettings();
      const rewardCoins = Number(settings.earningRules?.coinsPerVerifiedBooking) || 0;
      let rewardMessage = '';
      if (rewardCoins > 0) {
        const result = await walletService.credit(booking.worker, rewardCoins, {
          type: 'EARN',
          description: 'कार्य सत्यापन के बदले RozCoins',
          refType: 'booking',
          refId: booking._id,
          uniqueKey: `booking-reward-${booking._id}`,
        });
        rewardMessage = ` और ${result.transaction?.amount > 0 ? result.transaction.amount : rewardCoins} RozCoins जमा हुए।`;
      }

      booking.status = 'verified';
      booking.verifiedAt = new Date();
      booking.rewarded = true;
      await booking.save();

      if (booking.application) {
        await Application.findByIdAndUpdate(booking.application, { status: 'completed' });
      }

      await notificationService.emit(booking.worker, {
        title: 'बुकिंग पूर्ण',
        message: `आपका कार्य सत्यापित हो गया। बुकिंग पूरी हुई।${rewardMessage}`,
        type: 'wallet',
        booking: booking._id,
      });
      await notificationService.emit(booking.employer, {
        title: 'बुकिंग पूर्ण',
        message: 'बुकिंग सत्यापित हो गई और पूरी हो गई।',
        type: 'booking',
        booking: booking._id,
      });

      break;
    }
    case 'cancel': {
      if (!isWorker && !isEmployer && !isAdmin) {
        throw new ApiError(403, 'केवल बुकिंग से जुड़े पक्ष ही रद्द कर सकते हैं।');
      }
      if (!['pending', 'accepted', 'work_started'].includes(booking.status)) {
        throw new ApiError(400, 'इस स्थिति में बुकिंग रद्द नहीं की जा सकती।');
      }
      booking.status = 'cancelled';
      // A booking created from an application must release it, otherwise the
      // application stays 'accepted' forever and the worker's apply coin is lost.
      if (booking.application) {
        await Application.findByIdAndUpdate(booking.application, { status: 'cancelled' });
        if (booking.job) {
          try {
            await walletService.refundApplyCoins(booking.job, booking.worker);
          } catch (err) {
            console.error(`[bookings] refund failed for booking ${booking._id}: ${err.message}`);
          }
        }
      }
      const other = isWorker ? booking.employer : booking.worker;
      await notificationService.emit(other, {
        title: 'बुकिंग रद्द',
        message: 'बुकिंग रद्द कर दी गई है।',
        type: 'booking',
        booking: booking._id,
      });
      break;
    }
    default:
      throw new ApiError(400, 'अमान्य कार्रवाई (action) है।');
  }

  await booking.save();
  const updated = await populateBooking(Booking.findById(booking._id));
  res.json({ booking: updated });
});