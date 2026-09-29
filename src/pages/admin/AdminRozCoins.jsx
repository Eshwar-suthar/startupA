import { useEffect, useState } from 'react'
import { Coins, TrendingUp, TrendingDown, RotateCcw, SlidersHorizontal, Search, UserCog } from 'lucide-react'
import {
  getCoinSummary,
  adjustCoins,
  getTransactions,
  getUsers,
} from '../../services/admin.js'
import { formatDateTime } from '../../utils/format.js'
import { statusBadge } from '../../utils/status.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Modal from '../../components/Modal.jsx'
import { useToast } from '../../context/ToastContext.jsx'

export default function AdminRozCoins() {
  const { showToast } = useToast()
  const [summary, setSummary] = useState(null)
  const [txns, setTxns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')

  const [adjModal, setAdjModal] = useState(false)
  const [adjUserQuery, setAdjUserQuery] = useState('')
  const [adjUsers, setAdjUsers] = useState([])
  const [adjForm, setAdjForm] = useState({ userId: '', amount: '', reason: '' })
  const [savingAdj, setSavingAdj] = useState(false)

  function load(extra = {}) {
    setLoading(true)
    setError('')
    Promise.all([
      getCoinSummary(),
      getTransactions({ type: extra.type || typeFilter || undefined, search: extra.search || search || undefined, limit: 25 }),
    ])
      .then(([s, t]) => {
        setSummary(s?.summary || s?.data || s)
        setTxns(t?.transactions || t?.data || t || [])
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function searchUsers(q) {
    setAdjUserQuery(q)
    if (!q.trim()) {
      setAdjUsers([])
      return
    }
    getUsers({ search: q, limit: 8 })
      .then((r) => setAdjUsers(r?.users || r?.data || []))
      .catch(() => setAdjUsers([]))
  }

  function submitAdjust(e) {
    e.preventDefault()
    const amount = Number(adjForm.amount)
    if (!adjForm.userId || !amount || amount === 0 || !Number.isInteger(amount)) {
      showToast('यूज़र और पूर्णांक राशि चुनें (शून्य नहीं)।', 'error')
      return
    }
    setSavingAdj(true)
    adjustCoins({ userId: adjForm.userId, amount, reason: adjForm.reason })
      .then(() => {
        showToast('RozCoins समायोजित कर दिए गए।', 'success')
        setAdjModal(false)
        setAdjForm({ userId: '', amount: '', reason: '' })
        setAdjUsers([])
        setAdjUserQuery('')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSavingAdj(false))
  }

  const cards = [
    { icon: TrendingUp, label: 'कुल कमाई', value: summary?.earned, accent: 'green' },
    { icon: TrendingDown, label: 'कुल खर्च', value: summary?.used, accent: 'red' },
    { icon: RotateCcw, label: 'रिफंड', value: summary?.refunded, accent: 'amber' },
    { icon: SlidersHorizontal, label: 'एडमिन समायोजन', value: summary?.adjustments, accent: 'slate' },
    { icon: Coins, label: 'कुल लेन-देन', value: summary?.total, accent: 'roz-orange' },
  ]

  const selectedUser = adjUsers.find((u) => String(u._id) === String(adjForm.userId))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">RozCoins प्रबंधन</h1>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAdjModal(true)} className="btn-primary">
            <UserCog className="h-4 w-4" /> सिक्के समायोजित करें
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <div className={`w-fit rounded-xl p-2.5 ${c.accent === 'green' ? 'bg-emerald-50 text-emerald-600' : c.accent === 'red' ? 'bg-red-50 text-red-600' : c.accent === 'amber' ? 'bg-amber-50 text-amber-600' : c.accent === 'slate' ? 'bg-slate-50 text-slate-600' : 'bg-orange-50 text-roz-orange'}`}>
              <c.icon className="h-5 w-5" />
            </div>
            <p className="mt-2 truncate text-sm text-slate-500 dark:text-slate-400">{c.label}</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{c.value ?? '—'}</p>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <SlidersHorizontal className="h-5 w-5 text-roz-blue" /> लेन-देन इतिहास
          </h2>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              load({ type: typeFilter, search })
            }}
          >
            <select
              className="input w-auto"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">सभी प्रकार</option>
              <option value="EARN">कमाई</option>
              <option value="REWARD">रिवॉर्ड</option>
              <option value="BONUS">बोनस</option>
              <option value="USE">लागत</option>
              <option value="REFUND">रिफंड</option>
              <option value="ADMIN_ADJUSTMENT">एडमिन समायोजन</option>
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input w-52 pl-9"
                placeholder="खोजें (विवरण, ref…)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-outline">फ़िल्टर</button>
          </form>
        </div>

        <div className="mt-4">
          {loading ? (
            <RowSkeleton count={8} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load()} />
          ) : txns.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="px-4 py-3">यूज़र</th>
                    <th className="px-4 py-3">प्रकार</th>
                    <th className="px-4 py-3">विवरण</th>
                    <th className="px-4 py-3">बदलाव</th>
                    <th className="px-4 py-3">शेष</th>
                    <th className="px-4 py-3">दिनांक</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {txns.map((t) => {
                    const st = statusBadge('transaction', t.type)
                    const amt = Number(t.amount ?? 0)
                    const credit = amt >= 0
                    return (
                      <tr key={t._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">
                          {t.user?.name || '—'}
                        </td>
                        <td className="px-4 py-3"><span className={`badge ${st.cls}`}>{st.label}</span></td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{t.description || '—'}</td>
                        <td className="px-4 py-3 font-semibold">
                          <span className={`inline-flex items-center gap-0.5 ${credit ? 'text-emerald-600' : 'text-red-600'}`}>
                            {credit ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                            {Math.abs(amt)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                          {t.balanceAfter !== undefined ? t.balanceAfter : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{formatDateTime(t.createdAt)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={SlidersHorizontal} title="कोई लेन-देन नहीं" text="फ़िल्टर बदलकर देखें।" />
          )}
        </div>
      </div>

      {/* Adjust coins modal */}
      <Modal
        open={adjModal}
        onClose={() => setAdjModal(false)}
        title="RozCoins समायोजित करें"
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setAdjModal(false)}>रद्द करें</button>
            <button type="submit" form="adj-form" disabled={savingAdj} className="btn-primary">
              {savingAdj ? 'सेव हो रहा है…' : 'समायोजित करें'}
            </button>
          </>
        }
      >
        <form id="adj-form" onSubmit={submitAdjust} className="space-y-4">
          <div>
            <label className="label">यूज़र खोजें</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-9"
                placeholder="नाम / मोबाइल / ईमेल लिखें…"
                value={adjUserQuery}
                onChange={(e) => searchUsers(e.target.value)}
                onBlur={() => setTimeout(() => setAdjUsers([]), 200)}
              />
            </div>
            {adjUsers.length ? (
              <ul className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                {adjUsers.map((u) => (
                  <li key={u._id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-orange-50 dark:hover:bg-slate-800"
                      onMouseDown={() => {
                        setAdjForm({ ...adjForm, userId: u._id })
                        setAdjUsers([])
                        setAdjUserQuery(`${u.name} (${u.mobile})`)
                      }}
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-100">{u.name}</span>
                      <span className="text-xs text-slate-400">{u.mobile} · {u.role}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {adjForm.userId && selectedUser ? (
              <p className="mt-1 text-xs text-emerald-600">चयनित: {selectedUser.name} ({selectedUser.mobile})</p>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">राशि (+ जोड़ें / - काटें)</label>
              <input
                className="input"
                type="number"
                value={adjForm.amount}
                onChange={(e) => setAdjForm({ ...adjForm, amount: e.target.value })}
                placeholder="जैसे 50 या -50"
              />
            </div>
            <div>
              <label className="label">कारण</label>
              <input className="input" value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} placeholder="जैसे रिफंड / बोनस" />
            </div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            ध्यान दें: समायोजन हमेशा लेन-देन रिकॉर्ड के साथ सुरक्षित रहता है और उपयोगकर्ता को सूचना जाती है।
          </div>
        </form>
      </Modal>
    </div>
  )
}