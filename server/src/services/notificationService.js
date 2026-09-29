import Notification from '../models/Notification.js';
import User from '../models/User.js';

export const emit = async (userId, { title, message, type = 'general', booking = null }) => {
  if (!userId) return null;
  try {
    const notification = await Notification.create({
      user: userId,
      title,
      message: message || '',
      type,
      booking: booking || null,
    });
    return notification;
  } catch (err) {
    console.error('Notification create error:', err.message);
    return null;
  }
};

export const broadcast = async ({ title, message, type = 'admin', role = null }) => {
  const filter = role ? { role } : {};
  const users = await User.find(filter).select('_id');
  const notifications = users.map((u) => ({
    user: u._id,
    title,
    message: message || '',
    type,
  }));
  if (notifications.length > 0) {
    await Notification.insertMany(notifications);
  }
  return notifications.length;
};

// Splits a stored date value into booking.date / booking.startTime friendly
// parts. Accepts both plain strings ('2026-10-01', '10:00') and Date objects.
export const splitSchedule = (value) => {
  if (!value) return { date: '', startTime: '' };
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return { date: String(value), startTime: '' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    startTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

// One place that builds the "New Booking Request" text so every entry point
// (direct booking, booking from an accepted application) tells the worker the
// same thing: who, which job, when, how much, where and why.
export const notifyNewBookingRequest = async ({
  booking,
  employerName = '',
  jobTitle = '',
  date = '',
  startTime = '',
  price = 0,
  location = '',
  note = '',
}) => {
  const lines = [`${employerName || 'नियोक्ता'} ने आपको बुकिंग अनुरोध भेजा है।`];
  if (jobTitle) lines.push(`काम: ${jobTitle}`);
  if (date) lines.push(`तारीख: ${date}`);
  if (startTime) lines.push(`समय: ${startTime}`);
  if (price) lines.push(`कीमत: ₹${price}`);
  if (location) lines.push(`लोकेशन: ${location}`);
  if (note) lines.push(`नोट: ${note}`);
  lines.push('कृपया स्वीकार या अस्वीकार करें।');

  return emit(booking.worker, {
    title: 'नई बुकिंग अनुरोध',
    message: lines.join(' · '),
    type: 'booking',
    booking: booking._id,
  });
};

const notificationService = { emit, broadcast, splitSchedule, notifyNewBookingRequest };

export default notificationService;
