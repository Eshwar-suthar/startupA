import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, CheckCheck, RefreshCw, IndianRupee, MapPin, CalendarDays, Clock, StickyNote, Briefcase, Phone, Check, X, PlayCircle, CheckCircle2, ShieldCheck } from 'lucide-react'
import { getNotifications, markRead, markAllRead } from '../services/notifications.js'
import { bookingAction } from '../services/bookings.js'
import { timeAgo, formatINR } from '../utils/format.js'
import { BOOKING_STATUS, bookingActionsFor } from '../utils/status.js'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

const ACTION_ICONS = {
  accept: Check,
  reject: X,
  start: PlayCircle,
  complete: CheckCircle2,
  verify: ShieldCheck,
}

const CONFIRM_TEXT = {
  reject: 'इस बुकिंग को अस्वीकार करें?',
  verify: 'कार्य सत्यापित करें? मज़दूर को RozCoins रिवॉर्ड मिलेगा।',
}

function BookingDetails({ booking, role, busy, onAction }) {
  const b = booking
  const st = BOOKING_STATUS[b.status]
  const actions = bookingActionsFor(b.status, role)
  const other = role === 'employer' ? b.worker : b.employer

  return (
    <div className="mt-3 rounded-xl border border-orange-100 bg-orange-50/50 p-3 dark:border-orange-900 dark:bg-orange-950/40">
      <div className="flex flex-wrap items-center gap-2">
        {st ? <span className={`badge ${st.cls}`}>{st.label}</span> : null}
        {other?.name ? (
          <span className="text-xs text-slate-500">
            {role === 'employer' ? 'मज़दूर' : 'नियोक्ता'}: <strong className="text-slate-700 dark:text-slate-200">{other.name}</strong>
          </span>
        ) : null}
      </div>

      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-slate-600 sm:grid-cols-2">
        {b.job?.title ? (
          <div className="flex items-center gap-1.5">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-roz-orange" />
            <span className="truncate">{b.job.title}</span>
          </div>
        ) : null}
        <div className="flex items-center gap-1.5">
          <IndianRupee className="h-3.5 w-3.5 shrink-0 text-roz-orange" />
          {formatINR(b.price)}
        </div>
        {b.date ? (
          <div className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            {b.date}
          </div>
        ) : null}
        {b.startTime ? (
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            {b.startTime}
          </div>
        ) : null}
        {b.location ? (
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-roz-blue" />
            {b.location}
          </div>
        ) : null}
      </dl>

      {b.note ? (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-roz-orange" />
          {b.note}
        </p>
      ) : null}

      {other?.mobile && b.status !== 'rejected' ? (
        <a
          href={`tel:+91${other.mobile}`}
          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-roz-blue hover:underline"
        >
          <Phone className="h-3.5 w-3.5" />
          {other.name} को कॉल करें: {other.mobile}
        </a>
      ) : null}

      {actions.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {actions.map((a) => {
            const Icon = ACTION_ICONS[a.action]
            return (
              <button
                key={a.action}
                type="button"
                disabled={busy === `${b._id}:${a.action}`}
                onClick={(e) => {
                  e.stopPropagation()
                  onAction(b, a)
                }}
                className={`${a.cls} btn-sm`}
              >
                {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                {busy === `${b._id}:${a.action}` ? a.busy : a.label}
              </button>
            )
          })}
          <Link to="/my-bookings" className="btn-outline btn-sm self-center">
            सभी बुकिंग देखें
          </Link>
        </div>
      ) : (
        <Link to="/my-bookings" className="mt-3 inline-block text-xs font-semibold text-roz-blue hover:underline">
          मेरी बुकिंग देखें
        </Link>
      )}
    </div>
  )
}

export default function Notifications() {
  const { showToast } = useToast()
  const { user } = useAuth()
  const role = user?.role
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    getNotifications()
      .then((resp) => setItems(resp?.notifications || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  async function handleRead(n) {
    if (n.read) return
    markRead(n._id)
      .then(() => load())
      .catch(() => load())
  }

  function handleAllRead() {
    markAllRead()
      .then(() => {
        showToast('सभी सूचनाएं पढ़ी गईं।', 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
  }

  // Real API call — the booking state comes back from the server, never cached.
  function handleBookingAction(b, meta) {
    if (meta.confirm && !window.confirm(CONFIRM_TEXT[meta.action] || 'क्या आप निश्चित हैं?')) return
    setBusy(`${b._id}:${meta.action}`)
    bookingAction(b._id, meta.action)
      .then(() => {
        showToast(`बुकिंग ${meta.label} की गई।`, 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">सूचनाएं</h1>
        <div className="flex gap-2">
          <button type="button" onClick={load} className="btn-ghost btn-sm" aria-label="रिफ्रेश">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button type="button" onClick={handleAllRead} className="btn-outline btn-sm">
            <CheckCheck className="h-4 w-4" /> सभी पढ़ी गई
          </button>
        </div>
      </div>

      {loading ? (
        <RowSkeleton count={6} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : items.length ? (
        <ul className="card divide-y divide-slate-100">
          {items.map((n) => (
            <li key={n._id} className="p-4">
              <button
                type="button"
                onClick={() => handleRead(n)}
                className={`flex w-full items-start gap-4 text-left transition-colors hover:bg-slate-50 ${
                  n.read ? 'opacity-60' : ''
                }`}
              >
                <span
                  className={`mt-1 rounded-lg p-2 ${
                    n.read ? 'bg-slate-100 text-slate-400' : 'bg-orange-50 text-roz-orange'
                  }`}
                >
                  <Bell className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {n.title || n.message || 'सूचना'}
                  </span>
                  {n.title && n.message ? (
                    <span className="mt-0.5 block text-sm text-slate-500">{n.message}</span>
                  ) : null}
                  <span className="mt-0.5 block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                </span>
                {!n.read ? (
                  <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-roz-orange" aria-label="नई सूचना" />
                ) : null}
              </button>

              {n.booking ? (
                <BookingDetails
                  booking={n.booking}
                  role={role}
                  busy={busy}
                  onAction={handleBookingAction}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="card">
          <EmptyState
            icon={Bell}
            title="कोई सूचना नहीं"
            text="अभी कोई सूचना नहीं है। जब नई गतिविधि होगी तो यहाँ दिखेगी।"
          />
        </div>
      )}
    </div>
  )
}
