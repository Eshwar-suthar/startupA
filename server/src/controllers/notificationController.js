import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id })
      .populate({
        path: 'booking',
        populate: [
          { path: 'job', select: 'title' },
          { path: 'worker', select: 'name mobile city' },
          { path: 'employer', select: 'name mobile city' },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(50),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ notifications, unreadCount });
});

export const markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) throw new ApiError(404, 'सूचना नहीं मिली।');
  if (String(notification.user) !== String(req.user._id)) {
    throw new ApiError(403, 'आपके पास यह सूचना पढ़ने की अनुमति नहीं है।');
  }
  notification.read = true;
  await notification.save();
  res.json({ notification });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ message: 'सभी सूचनाएँ पढ़ी हुई चिह्नित कर दी गईं।' });
});