import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, MapPin, IndianRupee, PlayCircle, CheckCircle2, XCircle, ShieldCheck, Check, X, CalendarDays, Clock, StickyNote, Phone } from 'lucide-react'
import { myBookings, bookingAction } from '../services/bookings.js'
import { formatINR, formatDateTime } from '../utils/format.js'
import { BOOKING_STATUS, bookingActionsFor } from '../utils/status.js'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

const timeline = ['pending', 'accepted', 'work_started', 'completed', 'verified']

const ACTION_ICONS = {
  accept: Check,
  reject: X,
  start: PlayCircle,
  complete: CheckCircle2,
  verify: ShieldCheck,
  cancel: XCircle,
}

const CONFIRM_TEXT = {
  reject: 'इस बुकिंग को अस्वीकार करें?',
  cancel: 'इस बुकिंग को रद्द करें?',
  verify: 'कार्य सत्यापित करें? मज़दूर को RozCoins रिवॉर्ड मिलेगा।',
}

function StatusTimeline({ status }) {
  const currentIdx = timeline.indexOf(status)
  if (currentIdx < 0) return null
  return (
    <div className="mt-3 flex items-center gap-1">
      {timeline.map((s, i) => {
        const done = i <= currentIdx && status !== 'cancelled'
        const St = BOOKING_STATUS[s] || { label: s }
        return (
          <div key={s} className="flex flex-1 flex-col items-center gap-1">
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full ${
                done ? 'bg-roz-orange' : 'bg-slate-200'
              }`}
              title={St.label}
            >
              {done ? <CheckCircle2 className="h-3 w-3 text-white" /> : null}
            </span>
            <span className={`text-[10px] ${done ? 'text-roz-orange font-semibold' : 'text-slate-400'}`}>
              {St.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default function MyBookings() {
  const { user } = useAuth()
  const role = user?.role
  const isEmployer = role === 'employer'
  const { showToast } = useToast()

  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    myBookings()
      .then((resp) => setBookings(resp?.bookings || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function handleAction(b, action, meta) {
    if (meta.confirm && !window.confirm(CONFIRM_TEXT[action] || 'क्या आप निश्चित हैं?')) return
    setBusy(`${b._id}:${action}`)
    bookingAction(b._id, action)
      .then(() => {
        showToast(`बुकिंग ${meta.label} की गई।`, 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">मेरी बुकिंग्स</h1>

      {loading ? (
        <RowSkeleton count={6} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : bookings.length ? (
        <div className="card divide-y divide-slate-100">
          {bookings.map((b) => {
            const st = BOOKING_STATUS[b.status] || { label: b.status, cls: 'bg-slate-100 text-slate-600' }
            const other = isEmployer ? b.worker : b.employer
            const actions = bookingActionsFor(b.status, role)
            return (
              <div key={b._id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/jobs/${b.job?._id}`} className="font-bold text-slate-800 dark:text-slate-100 hover:text-roz-orange">
                    {b.job?.title || 'काम'}
                  </Link>
                  <span className={`badge ${st.cls}`}>{st.label}</span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <IndianRupee className="h-4 w-4 text-roz-orange" /> {formatINR(b.price ?? b.amount)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-roz-blue" /> {b.location || b.job?.location || '—'}
                  </span>
                  {b.date ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-4 w-4 text-slate-400" /> {b.date}
                    </span>
                  ) : null}
                  {b.startTime ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-4 w-4 text-slate-400" /> {b.startTime}
                    </span>
                  ) : null}
                  <span className="text-xs text-slate-400">{formatDateTime(b.scheduledAt || b.createdAt)}</span>
                </div>

                {b.note ? (
                  <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-roz-orange" />
                    {b.note}
                  </p>
                ) : null}

                {other ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>
                      {isEmployer ? 'मज़दूर' : 'नियोक्ता'}: <strong className="text-slate-700 dark:text-slate-200">{other.name}</strong>
                    </span>
                    {other.mobile ? (
                      <>
                        <a
                          href={`tel:+91${other.mobile}`}
                          className="inline-flex items-center gap-1 font-semibold text-roz-blue hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {other.mobile}
                        </a>
                        <a
                          href={`https://wa.me/91${other.mobile}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-outline btn-sm"
                        >
                          व्हाट्सएप
                        </a>
                      </>
                    ) : null}
                    <Link to={`/messages/${other._id}`} className="btn-outline btn-sm">
                      संदेश
                    </Link>
                  </div>
                ) : null}

                <StatusTimeline status={b.status} />

                {actions.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {actions.map((a) => {
                      const Icon = ACTION_ICONS[a.action]
                      return (
                        <button
                          key={a.action}
                          type="button"
                          disabled={busy === `${b._id}:${a.action}`}
                          onClick={() => handleAction(b, a.action, a)}
                          className={`${a.cls} btn-sm`}
                        >
                          {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                          {busy === `${b._id}:${a.action}` ? a.busy : a.label}
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={CalendarCheck}
            title="कोई बुकिंग नहीं"
            text="बुकिंग अनुरोध आने पर यहाँ दिखाई देगा।"
          />
        </div>
      )}
    </div>
  )
}
