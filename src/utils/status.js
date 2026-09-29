export const JOB_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700' },
  approved: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700' },
  suspended: { label: 'निलंबित', cls: 'bg-slate-200 text-slate-600' },
}

export const APPLICATION_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700' },
  pending_admin_approval: { label: 'एडमिन अनुमोदन लंबित', cls: 'bg-orange-100 text-orange-700' },
  accepted: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700' },
  cancelled: { label: 'रद्द', cls: 'bg-slate-200 text-slate-600' },
  completed: { label: 'पूर्ण', cls: 'bg-blue-100 text-blue-700' },
}

export const BOOKING_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700' },
  accepted: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700' },
  cancelled: { label: 'रद्द', cls: 'bg-slate-200 text-slate-600' },
  work_started: { label: 'काम शुरू', cls: 'bg-sky-100 text-sky-700' },
  completed: { label: 'पूर्ण', cls: 'bg-blue-100 text-blue-700' },
  verified: { label: 'सत्यापित', cls: 'bg-teal-100 text-teal-700' },
}

// The allowed booking transitions, in the order the flow runs. `from` is the
// status a booking must be in, `roles` who may trigger it, and `next` the
// status the API moves it to.
export const BOOKING_FLOW = [
  { action: 'accept', from: 'pending', roles: ['worker'], next: 'accepted', label: 'Accept', busy: 'स्वीकार हो रहा है…', cls: 'btn-primary', confirm: false },
  { action: 'reject', from: 'pending', roles: ['worker'], next: 'rejected', label: 'Reject', busy: 'अस्वीकार हो रहा है…', cls: 'btn-danger', confirm: true },
  { action: 'start', from: 'accepted', roles: ['worker'], next: 'work_started', label: 'Start Work', busy: 'शुरू हो रहा है…', cls: 'btn-primary', confirm: false },
  { action: 'complete', from: 'work_started', roles: ['worker'], next: 'completed', label: 'Work Completed', busy: 'पूर्ण हो रहा है…', cls: 'btn-primary', confirm: false },
  { action: 'verify', from: 'completed', roles: ['employer'], next: 'verified', label: 'Verify Work', busy: 'सत्यापित हो रहा है…', cls: 'btn-secondary', confirm: true },
  { action: 'cancel', from: ['pending', 'accepted', 'work_started'], roles: ['worker', 'employer'], next: 'cancelled', label: 'रद्द करें', busy: 'रद्द हो रहा है…', cls: 'btn-danger', confirm: true },
]

export function bookingActionsFor(status, role) {
  return BOOKING_FLOW.filter((s) => {
    const from = Array.isArray(s.from) ? s.from : [s.from]
    return from.includes(status) && (!role || s.roles.includes(role))
  })
}

export const PAYMENT_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700' },
  successful: { label: 'सफल', cls: 'bg-emerald-100 text-emerald-700' },
  failed: { label: 'विफल', cls: 'bg-red-100 text-red-700' },
  refunded: { label: 'रिफंड', cls: 'bg-purple-100 text-purple-700' },
}

export const TRANSACTION_TYPE = {
  PURCHASE: { label: 'खरीद', cls: 'bg-emerald-100 text-emerald-700' },
  EARN: { label: 'कमाई', cls: 'bg-green-100 text-green-700' },
  REWARD: { label: 'रिवॉर्ड', cls: 'bg-teal-100 text-teal-700' },
  BONUS: { label: 'बोनस', cls: 'bg-sky-100 text-sky-700' },
  USE: { label: 'लागत', cls: 'bg-red-100 text-red-700' },
  REFUND: { label: 'रिफंड', cls: 'bg-purple-100 text-purple-700' },
  ADMIN_ADJUSTMENT: { label: 'एडमिन समायोजन', cls: 'bg-orange-100 text-orange-700' },
}

export const COIN_REQUEST_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700' },
  approved: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700' },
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
  const entry = map[status] || { label: status, cls: 'bg-slate-100 text-slate-600' }
  return entry
}