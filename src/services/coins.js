import { apiRequest } from './api.js'

export function getCoinRequests() {
  return apiRequest('/coins/requests')
}

export function createCoinRequest(payload) {
  return apiRequest('/coins/requests', { method: 'POST', body: payload })
}