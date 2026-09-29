import { apiRequest } from './api.js'

export function getNotifications(params) {
  return apiRequest('/notifications', { params })
}

export function markRead(id) {
  return apiRequest(`/notifications/${id}/read`, { method: 'PUT' })
}

export function markAllRead() {
  return apiRequest('/notifications/read-all', { method: 'PUT' })
}