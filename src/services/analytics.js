import { apiRequest } from './api.js';

export function trackVisit(visitorId) {
  return apiRequest('/analytics/track', { method: 'POST', body: { visitorId } });
}

export function getAdminAnalytics() {
  return apiRequest('/admin/analytics');
}
