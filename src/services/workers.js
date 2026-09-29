import { apiRequest } from './api.js'

export function getWorkers(params) {
  return apiRequest('/users/workers', { params })
}

export function getEmployers(params) {
  return apiRequest('/users/employers', { params })
}

export function getWorkerProfile(id) {
  return apiRequest(`/users/${id}`)
}

export function getWorkerReviews(id, params) {
  return apiRequest(`/reviews/worker/${id}`, { params })
}