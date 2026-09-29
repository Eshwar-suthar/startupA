import { apiRequest } from './api.js'

export function getJobs(params) {
  return apiRequest('/jobs', { params })
}

export function getJob(id) {
  return apiRequest(`/jobs/${id}`)
}

export function createJob(payload) {
  return apiRequest('/jobs', { method: 'POST', body: payload })
}

export function updateJob(id, payload) {
  return apiRequest(`/jobs/${id}`, { method: 'PUT', body: payload })
}

export function deleteJob(id) {
  return apiRequest(`/jobs/${id}`, { method: 'DELETE' })
}

export function myJobs(params) {
  return apiRequest('/jobs/my', { params })
}

export function apply(jobId, payload) {
  return apiRequest(`/jobs/${jobId}/apply`, { method: 'POST', body: payload })
}

export function applicationsForJob(jobId, params) {
  return apiRequest(`/jobs/${jobId}/applications`, { params })
}

export function myApplications(params) {
  return apiRequest('/applications/my', { params })
}

export function updateApplication(id, payload) {
  return apiRequest(`/applications/${id}`, { method: 'PUT', body: payload })
}