import asyncHandler from '../utils/asyncHandler.js';
import Visitor from '../models/Visitor.js';
import SiteStat, { getOrCreateSiteStat } from '../models/SiteStat.js';

/**
 * POST /api/analytics/track
 * Public endpoint. Body: { visitorId: string }
 * - Creates/updates a Visitor record (unique by visitorId).
 * - Increments totalVisits on every accepted track call.
 * - Increments uniqueVisitors only when a new visitorId is seen.
 * - Tracks today's visits (resets when UTC date changes).
 *
 * The frontend should call this once per browser session to avoid
 * inflating counts on refresh (sessionStorage guard). The backend also
 * enforces uniqueness by visitorId for the uniqueVisitors counter.
 */
export const trackVisit = asyncHandler(async (req, res) => {
  const rawId = req.body?.visitorId;
  const visitorId = typeof rawId === 'string' ? rawId.trim().slice(0, 120) : '';

  if (!visitorId) {
    return res.status(400).json({ message: 'visitorId is required' });
  }

  const now = new Date();
  const todayDate = now.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)

  // Upsert visitor; $setOnInsert tells us if this is a new unique visitor.
  const visitorResult = await Visitor.updateOne(
    { visitorId },
    {
      $setOnInsert: { visitorId, firstSeenAt: now },
      $set: { lastSeenAt: now },
    },
    { upsert: true }
  );

  const isNewVisitor = Boolean(visitorResult.upsertedCount);

  // Ensure the singleton stats doc exists.
  await getOrCreateSiteStat();

  // Build atomic update for counters.
  const inc = { totalVisits: 1 };
  if (isNewVisitor) inc.uniqueVisitors = 1;

  // We need to handle the day rollover. Two-step: reset if date changed, then increment.
  // First, reset todayVisits when the stored date is different.
  await SiteStat.updateOne(
    { key: 'site', todayDate: { $ne: todayDate } },
    { $set: { todayVisits: 0, todayDate } }
  );

  // Then atomically increment.
  const stat = await SiteStat.findOneAndUpdate(
    { key: 'site' },
    { $inc: inc, $set: { todayDate } },
    { new: true, upsert: true }
  );

  // In case uniqueVisitors drifted (e.g. stat doc created after visitors existed),
  // self-heal by syncing from actual visitor count when a new visitor is added.
  if (isNewVisitor) {
    const actualUnique = await Visitor.countDocuments();
    if (actualUnique > stat.uniqueVisitors) {
      stat.uniqueVisitors = actualUnique;
      await stat.save();
    }
  }

  return res.json({
    tracked: true,
    isNewVisitor,
    stats: {
      totalVisits: stat.totalVisits,
      uniqueVisitors: stat.uniqueVisitors,
      todayVisits: stat.todayVisits,
      todayDate: stat.todayDate,
    },
  });
});

/**
 * GET /api/analytics/stats
 * Admin-only (route protects it). Returns current counters.
 */
export const getAnalyticsStats = asyncHandler(async (req, res) => {
  const stat = await getOrCreateSiteStat();
  const todayDate = new Date().toISOString().slice(0, 10);

  // Normalize today's count if day rolled over without a track event.
  let todayVisits = stat.todayVisits;
  if (stat.todayDate !== todayDate) {
    todayVisits = 0;
  }

  // Also expose the real unique visitor count from the source of truth.
  const uniqueVisitors = await Visitor.countDocuments();

  // Keep stored uniqueVisitors in sync if needed.
  if (stat.uniqueVisitors !== uniqueVisitors || stat.todayDate !== todayDate) {
    stat.uniqueVisitors = uniqueVisitors;
    if (stat.todayDate !== todayDate) {
      stat.todayVisits = 0;
      stat.todayDate = todayDate;
    }
    await stat.save();
  }

  res.json({
    stats: {
      totalVisits: stat.totalVisits,
      uniqueVisitors: stat.uniqueVisitors,
      todayVisits,
      todayDate,
    },
  });
});
