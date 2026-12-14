export const JOB_STATUS = {
  pending: { label: 'लंबित', cls: 'badge-warning' },
  approved: { label: 'स्वीकृत', cls: 'badge-success' },
  rejected: { label: 'अस्वीकृत', cls: 'badge-danger' },
  suspended: { label: 'निलंबित', cls: 'badge-neutral' },
}

export const APPLICATION_STATUS = {
  pending: { label: 'लंबित', cls: 'badge-warning' },
  pending_admin_approval: { label: 'एडमिन अनुमोदन लंबित', cls: 'badge-accent' },
  accepted: { label: 'स्वीकृत', cls: 'badge-success' },
  rejected: { label: 'अस्वीकृत', cls: 'badge-danger' },
  cancelled: { label: 'रद्द', cls: 'badge-neutral' },
  completed: { label: 'पूर्ण', cls: 'badge-info' },
}

export const BOOKING_STATUS = {
  pending: { label: 'लंबित', cls: 'badge-warning' },
  accepted: { label: 'स्वीकृत', cls: 'badge-success' },
  rejected: { label: 'अस्वीकृत', cls: 'badge-danger' },
  cancelled: { label: 'रद्द', cls: 'badge-neutral' },
  work_started: { label: 'काम शुरू', cls: 'badge-info' },
  completed: { label: 'पूर्ण', cls: 'badge-info' },
  verified: { label: 'सत्यापित', cls: 'badge-success' },
}

// The allowed booking transitions, in the order the flow runs. `from` is the
// status a booking must be in, `roles` who may trigger it, and `next` the
// status the API moves it to.
export const BOOKING_FLOW = [
  { action: 'accept', from: 'pending', roles: ['worker'], next: 'accepted', label: 'स्वीकार करें', busy: 'स्वीकार हो रहा है…', cls: 'btn-primary', confirm: false },
  { action: 'reject', from: 'pending', roles: ['worker'], next: 'rejected', label: 'अस्वीकार करें', busy: 'अस्वीकार हो रहा है…', cls: 'btn-danger', confirm: true },
  { action: 'start', from: 'accepted', roles: ['worker'], next: 'work_started', label: 'काम शुरू करें', busy: 'शुरू हो रहा है…', cls: 'btn-primary', confirm: false },
  { action: 'complete', from: 'work_started', roles: ['worker'], next: 'completed', label: 'काम पूर्ण करें', busy: 'पूर्ण हो रहा है…', cls: 'btn-primary', confirm: false },
  { action: 'verify', from: 'completed', roles: ['employer'], next: 'verified', label: 'काम सत्यापित करें', busy: 'सत्यापित हो रहा है…', cls: 'btn-secondary', confirm: true },
  { action: 'cancel', from: ['pending', 'accepted', 'work_started'], roles: ['worker', 'employer'], next: 'cancelled', label: 'रद्द करें', busy: 'रद्द हो रहा है…', cls: 'btn-danger', confirm: true },
]

export function bookingActionsFor(status, role) {
  return BOOKING_FLOW.filter((s) => {
    const from = Array.isArray(s.from) ? s.from : [s.from]
    return from.includes(status) && (!role || s.roles.includes(role))
  })
}

export const PAYMENT_STATUS = {
  pending: { label: 'लंबित', cls: 'badge-warning' },
  successful: { label: 'सफल', cls: 'badge-success' },
  failed: { label: 'विफल', cls: 'badge-danger' },
  refunded: { label: 'रिफंड', cls: 'badge-info' },
}

export const TRANSACTION_TYPE = {
  PURCHASE: { label: 'खरीद', cls: 'badge-success' },
  EARN: { label: 'कमाई', cls: 'badge-success' },
  REWARD: { label: 'रिवॉर्ड', cls: 'badge-success' },
  BONUS: { label: 'बोनस', cls: 'badge-info' },
  USE: { label: 'लागत', cls: 'badge-danger' },
  REFUND: { label: 'रिफंड', cls: 'badge-info' },
  ADMIN_ADJUSTMENT: { label: 'एडमिन समायोजन', cls: 'badge-accent' },
}

export const COIN_REQUEST_STATUS = {
  pending: { label: 'लंबित', cls: 'badge-warning' },
  approved: { label: 'स्वीकृत', cls: 'badge-success' },
  rejected: { label: 'अस्वीकृत', cls: 'badge-danger' },
}

export function statusBadge(kind, status) {
  const map =
    kind === 'job'
      ? JOB_STATUS
      : kind === 'application'
        ? APPLICATION_STATUS
        : kind === 'booking'
          ? BOOKING_STATUS
          : kind === 'transaction'
            ? TRANSACTION_TYPE
            : kind === 'coinrequest'
              ? COIN_REQUEST_STATUS
              : PAYMENT_STATUS
  const entry = map[status] || { label: status, cls: 'badge-neutral' }
  return entry
}
