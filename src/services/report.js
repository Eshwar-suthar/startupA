import { apiRequest } from './api.js'

export function submitReport(payload) {
  return apiRequest('/reports', { method: 'POST', body: payload })
}

export function myReports() {
  return apiRequest('/reports/my')
}

export function resolveReport(id, action) {
  return apiRequest(`/reports/${id}/${action}`, { method: 'PUT' })
}