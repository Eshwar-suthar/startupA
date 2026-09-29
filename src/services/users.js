import { apiRequest } from './api.js'

export function updateOwnProfile(payload) {
  return apiRequest('/users/profile', { method: 'PUT', body: payload })
}