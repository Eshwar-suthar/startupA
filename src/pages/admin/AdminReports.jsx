import { useEffect, useState } from 'react'
import { Flag, Check, X, AlertTriangle } from 'lucide-react'
import { getReports, resolveReport } from '../../services/admin.js'
import { formatDateTime, formatINR } from '../../utils/format.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { useToast } from '../../context/ToastContext.jsx'

export default function AdminReports() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    getReports({ limit: 25 })
      .then((resp) => setItems(resp?.reports || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function resolve(r, action) {
    setBusy(r._id)
    resolveReport(r._id, 'closed')
      .then(() => {
        showToast(`रिपोर्ट ${action === 'resolve' ? 'हल कर दी गई' : 'खारिज कर दी गई'}।`, 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">रिपोर्ट्स</h1>
      {loading ? (
        <RowSkeleton count={8} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : items.length ? (
        <div className="card divide-y divide-slate-100">
          {items.map((r) => (
            <div key={r._id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-slate-800">
                  <Flag className="mr-1 inline h-4 w-4 text-red-500" />
                  {r.reason || r.type || 'रिपोर्ट'}
                </p>
                <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {r.description || 'कोई विवरण नहीं।'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                द्वारा: {r.reporter?.name || '—'} · के विरुद्ध: {r.target?.name || r.targetUser?.name || '—'}
                {r.job?.title ? ` · काम: ${r.job.title}` : ''}
                {r.booking?.price ? ` · राशि: ${formatINR(r.booking.price)}` : ''}
              </p>
              {r.status === 'pending' ? (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={busy === r._id}
                    onClick={() => resolve(r, 'resolve')}
                    className="btn-secondary btn-sm"
                  >
                    <Check className="h-3.5 w-3.5" /> हल करें
                  </button>
                  <button
                    type="button"
                    disabled={busy === r._id}
                    onClick={() => resolve(r, 'reject')}
                    className="btn-outline btn-sm"
                  >
                    <X className="h-3.5 w-3.5" /> खारिज करें
                  </button>
                </div>
              ) : (
                <span className="badge mt-3 bg-slate-100 text-slate-600 capitalize">
                  {r.status}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={AlertTriangle}
            title="कोई रिपोर्ट नहीं"
            text="सभी रिपोर्ट्स यहाँ दिखेंगी। अभी सब कुछ सही चल रहा है।"
          />
        </div>
      )}
    </div>
  )
}