import { apiRequest } from './api.js'

export function submitReview(payload) {
  return apiRequest('/reviews', { method: 'POST', body: payload })
}