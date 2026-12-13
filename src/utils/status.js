export const JOB_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  approved: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' },
  suspended: { label: 'निलंबित', cls: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
}

export const APPLICATION_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  pending_admin_approval: { label: 'एडमिन अनुमोदन लंबित', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300' },
  accepted: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' },
  cancelled: { label: 'रद्द', cls: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  completed: { label: 'पूर्ण', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
}

export const BOOKING_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  accepted: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' },
  cancelled: { label: 'रद्द', cls: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  work_started: { label: 'काम शुरू', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
  completed: { label: 'पूर्ण', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' },
  verified: { label: 'सत्यापित', cls: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300' },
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
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  successful: { label: 'सफल', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  failed: { label: 'विफल', cls: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' },
  refunded: { label: 'रिफंड', cls: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' },
}

export const TRANSACTION_TYPE = {
  PURCHASE: { label: 'खरीद', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  EARN: { label: 'कमाई', cls: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300' },
  REWARD: { label: 'रिवॉर्ड', cls: 'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300' },
  BONUS: { label: 'बोनस', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
  USE: { label: 'लागत', cls: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' },
  REFUND: { label: 'रिफंड', cls: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300' },
  ADMIN_ADJUSTMENT: { label: 'एडमिन समायोजन', cls: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300' },
}

export const COIN_REQUEST_STATUS = {
  pending: { label: 'लंबित', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  approved: { label: 'स्वीकृत', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  rejected: { label: 'अस्वीकृत', cls: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' },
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
  const entry = map[status] || { label: status, cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' }
  return entry
}
