import { useEffect } from 'react';
import { trackVisit } from '../services/analytics.js';

const VISITOR_KEY = 'rozwork_visitor_id';
const SESSION_TRACKED_KEY = 'rozwork_visit_tracked';

// Generate a stable anonymous visitor id and persist it in localStorage.
function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (id && typeof id === 'string' && id.length >= 8) return id;
    // Prefer crypto.randomUUID when available.
    const rand = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_KEY, rand);
    return rand;
  } catch {
    // localStorage unavailable (private mode etc.) �?" fall back to a volatile id.
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * Tracks a site visit once per browser session.
 * - sessionStorage prevents double-counting on refresh within the same tab session.
 * - visitorId persists in localStorage so unique-visitor counting is stable across visits.
 * - Backend is the source of truth for totals/uniques.
 */
export default function useVisitTracker() {
  useEffect(() => {
    try {
      // Only count once per session/tab.
      if (sessionStorage.getItem(SESSION_TRACKED_KEY) === '1') return;

      const visitorId = getOrCreateVisitorId();
      // Mark as tracked immediately to avoid duplicate calls from React strict-mode double mount in dev.
      sessionStorage.setItem(SESSION_TRACKED_KEY, '1');

      trackVisit(visitorId).catch(() => {
        // If the request fails (e.g. backend offline), allow a retry next load.
        try {
          sessionStorage.removeItem(SESSION_TRACKED_KEY);
        } catch {
          /* ignore */
        }
      });
    } catch {
      // sessionStorage unavailable �?" still attempt a single fire-and-forget call.
      const visitorId = getOrCreateVisitorId();
      trackVisit(visitorId).catch(() => {});
    }
  }, []);
}
