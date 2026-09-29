import { useEffect, useState } from 'react'
import { FileText, Check, X, ShieldCheck, Coins } from 'lucide-react'
import { getApplications, moderateApplication } from '../../services/admin.js'
import { updateApplication } from '../../services/jobs.js'
import { formatINR, formatDateTime } from '../../utils/format.js'
import { APPLICATION_STATUS } from '../../utils/status.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { useToast } from '../../context/ToastContext.jsx'

const FILTERS = [
  { id: 'all', label: 'सभी' },
  { id: 'pending_admin_approval', label: 'एडमिन अनुमोदन' },
  { id: 'pending', label: 'लंबित' },
  { id: 'accepted', label: 'स्वीकृत' },
  { id: 'rejected', label: 'अस्वीकृत' },
]

export default function AdminApplications() {
  const { showToast } = useToast()
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [filter, setFilter] = useState('all')
  const [applyingFilter, setApplyingFilter] = useState(filter)

  function load(extra = {}) {
    setLoading(true)
    setError('')
    getApplications({ limit: 100, status: extra.status || (filter === 'all' ? undefined : filter) })
      .then((resp) => setApps(resp?.applications || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  function decide(a, status) {
    setBusy(a._id)
    const isModeration = a.status === 'pending_admin_approval'
    const req = isModeration ? moderateApplication(a._id, { status }) : updateApplication(a._id, { status })
    req
      .then(() => {
        if (isModeration) {
          showToast(
            status === 'accepted' ? 'एडमिन द्वारा स्वीकृत — बुकिंग बन गई। ✅' : 'आवेदन अस्वीकृत कर दिया गया।',
            status === 'accepted' ? 'success' : 'info'
          )
        } else {
          showToast('आवेदन अपडेट हो गया।', 'success')
        }
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">आवेदन प्रबंधन</h1>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setFilter(f.id)
              setApplyingFilter(f.id)
            }}
            className={`badge cursor-pointer ${filter === f.id ? 'bg-roz-orange text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <RowSkeleton count={8} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => load({ status: applyingFilter === 'all' ? undefined : applyingFilter })} />
        </div>
      ) : apps.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <th className="px-4 py-3">काम</th>
                <th className="px-4 py-3">मज़दूर</th>
                <th className="px-4 py-3">नियोक्ता</th>
                <th className="px-4 py-3">दाम</th>
                <th className="px-4 py-3">लागत</th>
                <th className="px-4 py-3">स्थिति</th>
                <th className="px-4 py-3 text-right">कार्य</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {apps.map((a) => {
                const st = APPLICATION_STATUS[a.status] || { label: a.status?.replaceAll('_', ' '), cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' }
                const pendingAdmin = a.status === 'pending_admin_approval'
                return (
                  <tr key={a._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{a.job?.title || '—'}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(a.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">{a.worker?.name || '—'}</td>
                    <td className="px-4 py-3">{a.job?.employer?.name || a.employer?.name || '—'}</td>
                    <td className="px-4 py-3">{formatINR(a.job?.price)}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Coins className="h-3.5 w-3.5" /> {a.coinCost ?? a.wallet?.appliedCoinCost ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        {pendingAdmin ? (
                          <>
                            <button
                              type="button"
                              disabled={busy === a._id}
                              onClick={() => decide(a, 'accepted')}
                              className="btn-ghost btn-sm text-emerald-600"
                              title="एडमिन द्वारा स्वीकृत (बुकिंग बनेगी)"
                            >
                              <ShieldCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={busy === a._id}
                              onClick={() => decide(a, 'rejected')}
                              className="btn-ghost btn-sm text-red-600"
                              title="एडमिन द्वारा अस्वीकृत"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : a.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              disabled={busy === a._id}
                              onClick={() => decide(a, 'accepted')}
                              className="btn-ghost btn-sm text-emerald-600"
                              title="स्वीकृत करें"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              disabled={busy === a._id}
                              onClick={() => decide(a, 'rejected')}
                              className="btn-ghost btn-sm text-red-600"
                              title="अस्वीकृत करें"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={FileText} title="कोई आवेदन नहीं" text="अभी कोई आवेदन नहीं आया।" />
        </div>
      )}
    </div>
  )
}