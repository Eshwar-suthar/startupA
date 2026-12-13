import { apiRequest } from './api.js'

export function register(payload) {
  return apiRequest('/auth/register', { method: 'POST', body: payload })
}

export function login(payload) {
  return apiRequest('/auth/login', { method: 'POST', body: payload })
}

export function me() {
  return apiRequest('/auth/me')
}

export function changePassword(payload) {
  return apiRequest('/auth/change-password', { method: 'POST', body: payload })
}

export function forgotPassword(payload) {
  return apiRequest('/auth/forgot-password', { method: 'POST', body: payload })
}

export function resetPassword({ email, token, newPassword }) {
  return apiRequest('/auth/reset-password', {
    method: 'POST',
    body: { email, token, newPassword },
  })
}