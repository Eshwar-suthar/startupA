import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { IndianRupee, TrendingUp } from 'lucide-react'
import { getTransactions, stats as getStats } from '../../services/admin.js'
import { formatINR, formatDateTime } from '../../utils/format.js'
import { statusBadge } from '../../utils/status.js'
import StatCard from '../../components/StatCard.jsx'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'

export default function AdminRevenue() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({})

  function load() {
    setLoading(true)
    setError('')
    Promise.all([
      getTransactions({ limit: 25 }),
      getStats(),
    ])
      .then(([resp, statsResp]) => {
        const list = resp?.transactions || resp?.data || resp || []
        setItems(list)
        setStats({
          total: statsResp?.stats?.revenue,
          count: resp?.total || list.length,
        })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">रेवेन्यू</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={IndianRupee} label="कुल रेवेन्यू" value={formatINR(stats.total)} accent="green" />
        <StatCard icon={TrendingUp} label="लेन-देन संख्या" value={stats.count} accent="roz-blue" />
        <StatCard
          icon={IndianRupee}
          label="औसत प्रति लेन-देन"
          value={stats.count ? formatINR(stats.total / stats.count) : '₹0'}
          accent="amber"
        />
      </div>

      {loading ? (
        <RowSkeleton count={8} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : items.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">यूज़र</th>
                <th className="px-4 py-3">रेफ़रेंस</th>
                <th className="px-4 py-3">प्रकार</th>
                <th className="px-4 py-3">राशि</th>
                <th className="px-4 py-3">स्थिति</th>
                <th className="px-4 py-3">दिनांक</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((t) => {
                const st = statusBadge('payment', t.status)
                const isCredit = t.type === 'credit'
                return (
                  <tr key={t._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">{t.user?.name || t.worker?.name || t.employer?.name || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{t.reference || t.orderId || '—'}</td>
                    <td className="px-4 py-3 capitalize">{t.type || 'topup'}</td>
                    <td className={`px-4 py-3 font-semibold ${isCredit ? 'text-emerald-600' : 'text-red-600'}`}>
                      {isCredit ? '+' : '-'}{formatINR(t.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(t.createdAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={IndianRupee} title="कोई लेन-देन नहीं" text="अभी कोई रेवेन्यू नहीं।" />
        </div>
      )}

      <p className="text-xs text-slate-400">
        सेवा शुल्क शून्य है। प्लेटफ़ॉर्म कमीशन बाद में जोड़ा जा सकता है।{' '}
        <Link to="/admin/settings" className="text-roz-blue hover:underline">सेटिंग्स देखें</Link>
      </p>
    </div>
  )
}