import { useEffect, useState } from 'react'
import { CreditCard, Coins } from 'lucide-react'
import { getPayments } from '../../services/admin.js'
import { formatINR, formatDateTime } from '../../utils/format.js'
import { statusBadge } from '../../utils/status.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'

export default function AdminPayments() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    getPayments({ limit: 25 })
      .then((resp) => setItems(resp?.payments || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">भुगतान</h1>
      {loading ? (
        <RowSkeleton count={8} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : items.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <th className="px-4 py-3">उपयोगकर्ता</th>
                <th className="px-4 py-3">RozCoins</th>
                <th className="px-4 py-3">राशि</th>
                <th className="px-4 py-3">प्लान</th>
                <th className="px-4 py-3">उद्देश्य</th>
                <th className="px-4 py-3">स्थिति</th>
                <th className="px-4 py-3">दिनांक</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((p) => {
                const st = statusBadge('payment', p.status) || { label: p.status, cls: 'bg-slate-100 text-slate-600' }
                return (
                  <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{p.user?.name || p.worker?.name || '—'}</p>
                      <p className="text-xs text-slate-400">{p.razorpayPaymentId || p.orderId || p.transactionId || p.razorpayOrderId || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Coins className="h-3.5 w-3.5" /> {p.coins ?? p.package?.coins ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{formatINR(p.amount)}</td>
                    <td className="px-4 py-3">{p.planName || p.package?.name || '—'}</td>
                    <td className="px-4 py-3 text-xs capitalize text-slate-500 dark:text-slate-400">{p.purpose || p.type || 'topup'}</td>
                    <td className="px-4 py-3"><span className={`badge ${st.cls}`}>{st.label}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(p.createdAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={CreditCard} title="कोई भुगतान नहीं" text="अभी कोई भुगतान नहीं हुआ।" />
        </div>
      )}
    </div>
  )
}