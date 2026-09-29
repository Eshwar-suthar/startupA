import { apiRequest } from './api.js'

export function getConversations() {
  return apiRequest('/conversations')
}

export function getMessages(userId, params) {
  return apiRequest(`/messages/${userId}`, { params })
}

export function sendMessage(payload) {
  return apiRequest('/messages', { method: 'POST', body: payload })
}