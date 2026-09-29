import { apiRequest } from './api.js'

export function getWallet() {
  return apiRequest('/wallet/me')
}