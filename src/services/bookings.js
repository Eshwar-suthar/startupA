import { apiRequest } from './api.js'

export function myBookings(params) {
  return apiRequest('/bookings/my', { params })
}

export function createBooking(payload) {
  return apiRequest('/bookings', { method: 'POST', body: payload })
}

export function booking(id) {
  return apiRequest(`/bookings/${id}`)
}

export function bookingAction(id, action, payload) {
  return apiRequest(`/bookings/${id}`, {
    method: 'PUT',
    body: { action, ...payload },
  })
}