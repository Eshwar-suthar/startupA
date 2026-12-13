import { useEffect, useState } from 'react'
import { CalendarCheck, Check } from 'lucide-react'
import { getBookings } from '../../services/admin.js'
import { bookingAction } from '../../services/bookings.js'
import { formatINR, formatDate } from '../../utils/format.js'
import { BOOKING_STATUS } from '../../utils/status.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { useToast } from '../../context/ToastContext.jsx'

export default function AdminBookings() {
  const { showToast } = useToast()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    getBookings({ limit: 25 })
      .then((resp) => setBookings(resp?.bookings || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function verify(b) {
    setBusy(b._id)
    bookingAction(b._id, 'verify')
      .then(() => {
        showToast('बुकिंग सत्यापित हो गई।', 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">बुकिंग्स</h1>
      {loading ? (
        <RowSkeleton count={8} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : bookings.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">काम</th>
                <th className="px-4 py-3">मज़दूर</th>
                <th className="px-4 py-3">नियोक्ता</th>
                <th className="px-4 py-3">राशि</th>
                <th className="px-4 py-3">स्थिति</th>
                <th className="px-4 py-3 text-right">कार्य</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => {
                const st = BOOKING_STATUS[b.status] || { label: b.status, cls: 'bg-slate-100 text-slate-600' }
                return (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{b.job?.title || '—'}</p>
                      <p className="text-xs text-slate-400">{formatDate(b.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">{b.worker?.name || '—'}</td>
                    <td className="px-4 py-3">{b.job?.employer?.name || b.employer?.name || '—'}</td>
                    <td className="px-4 py-3">{formatINR(b.price ?? b.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {b.status === 'completed' ? (
                        <button
                          type="button"
                          disabled={busy === b._id}
                          onClick={() => verify(b)}
                          className="btn-ghost btn-sm text-emerald-600"
                          title="सत्यापित करें"
                        >
                          <Check className="h-4 w-4" /> सत्यापित करें
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={CalendarCheck} title="कोई बुकिंग नहीं" text="अभी कोई बुकिंग नहीं हुई।" />
        </div>
      )}
    </div>
  )
}