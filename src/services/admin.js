import { apiRequest } from './api.js'

export function stats() {
  return apiRequest('/admin/stats')
}

export function getCharts() {
  return apiRequest('/admin/charts')
}

export function getCoinSummary() {
  return apiRequest('/admin/coins/summary')
}

export function getLocations() {
  return apiRequest('/admin/locations')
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

export function deleteJob(id) {
  return apiRequest(`/admin/jobs/${id}`, { method: 'DELETE' })
}

export function getApplications(params) {
  return apiRequest('/admin/applications', { params })
}

export function getApplication(id) {
  return apiRequest(`/admin/applications/${id}`)
}

export function moderateApplication(id, status) {
  return apiRequest(`/admin/applications/${id}`, { method: 'PUT', body: { status } })
}

export function getBookings(params) {
  return apiRequest('/admin/bookings', { params })
}

export function getPayments(params) {
  return apiRequest('/admin/payments', { params })
}

export function getTransactions(params) {
  return apiRequest('/admin/transactions', { params })
}

export function adjustCoins(payload) {
  return apiRequest('/admin/coins/adjust', { method: 'POST', body: payload })
}

export function getCoinRequests(params) {
  return apiRequest('/admin/coin-requests', { params })
}

export function reviewCoinRequest(id, payload) {
  return apiRequest(`/admin/coin-requests/${id}`, { method: 'PUT', body: payload })
}

export function getReports(params) {
  return apiRequest('/admin/reports', { params })
}

export function resolveReport(id, status) {
  return apiRequest(`/admin/reports/${id}`, { method: 'PUT', body: { status } })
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

export function broadcast(params) {
  return apiRequest('/admin/notify', { method: 'POST', body: params })
}

export function getSettings() {
  return apiRequest('/admin/settings')
}

export function updateSettings(payload) {
  return apiRequest('/admin/settings', { method: 'PUT', body: payload })
}