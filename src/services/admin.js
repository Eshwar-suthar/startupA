import { apiRequest } from './api.js'

export function stats() {
  return apiRequest('/admin/stats')
}

export function getUsers(params) {
  return apiRequest('/admin/users', { params })
}

export function updateUser(id, payload) {
  return apiRequest(`/admin/users/${id}`, { method: 'PUT', body: payload })
}

export function getJobs(params) {
  return apiRequest('/admin/jobs', { params })
}

export function updateJob(id, payload) {
  return apiRequest(`/admin/jobs/${id}`, { method: 'PUT', body: payload })
}

export function getApplications(params) {
  return apiRequest('/admin/applications', { params })
}

export function moderateApplication(id, status) {
  return apiRequest(`/admin/applications/${id}`, { method: 'PUT', body: { status } })
}

export function getBookings(params) {
  return apiRequest('/admin/bookings', { params })
}

export function getCoinRequests(params) {
  return apiRequest('/admin/coin-requests', { params })
}

export function reviewCoinRequest(id, payload) {
  return apiRequest(`/admin/coin-requests/${id}`, { method: 'PUT', body: payload })
}

export function getCategories(params) {
  return apiRequest('/admin/categories', { params })
}

export function createCategory(payload) {
  return apiRequest('/admin/categories', { method: 'POST', body: payload })
}

export function updateCategory(id, payload) {
  return apiRequest(`/admin/categories/${id}`, { method: 'PUT', body: payload })
}

export function deleteCategory(id) {
  return apiRequest(`/admin/categories/${id}`, { method: 'DELETE' })
}

export function getSettings() {
  return apiRequest('/admin/settings')
}

export function updateSettings(payload) {
  return apiRequest('/admin/settings', { method: 'PUT', body: payload })
}

export function getAnalytics() {
  return apiRequest('/admin/analytics')
}

export function getUserWallets(params) {
  return apiRequest('/admin/wallets', { params })
}

export function adjustUserCoins(userId, payload) {
  return apiRequest(`/admin/wallets/${userId}/adjust`, { method: 'POST', body: payload })
}
