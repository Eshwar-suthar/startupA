import Report from '../models/Report.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.body;

  if (!['job', 'user'].includes(targetType)) {
    throw new ApiError(422, 'targetType job या user होना चाहिए।');
  }
  if (!targetId || !reason || !String(reason).trim()) {
    throw new ApiError(422, 'targetId और reason आवश्यक हैं।');
  }

  if (targetType === 'job') {
    const job = await Job.findById(targetId);
    if (!job) throw new ApiError(404, 'जॉब नहीं मिली।');
  } else {
    const user = await User.findById(targetId);
    if (!user) throw new ApiError(404, 'उपयोगकर्ता नहीं मिला।');
  }

  const duplicate = await Report.findOne({ reporter: req.user._id, targetType, targetId });
  if (duplicate) {
    throw new ApiError(409, 'आप पहले ही इस पर रिपोर्ट कर चुके हैं।');
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason: String(reason).trim(),
    details: details || '',
  });

  res.status(201).json({ report });
});

export const myReports = asyncHandler(async (req, res) => {
  const reports = await Report.find({ reporter: req.user._id }).sort({ createdAt: -1 });
  res.json({ reports });
});