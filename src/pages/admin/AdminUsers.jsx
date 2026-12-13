import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, ShieldCheck, Ban, PauseCircle, PlayCircle, UserCog, Users } from 'lucide-react'
import { getUsers, updateUser } from '../../services/admin.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { useToast } from '../../context/ToastContext.jsx'

const ROLE_BADGE = {
  worker: 'bg-orange-50 text-roz-orange',
  employer: 'bg-blue-50 text-roz-blue',
  admin: 'bg-red-50 text-red-600',
}

export default function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('tab') || 'all'
  const q = searchParams.get('q') || ''
  const page = Number(searchParams.get('page')) || 1
  const { showToast } = useToast()

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [busy, setBusy] = useState(null)

  function updateParams(next) {
    const p = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([k, v]) => {
      if (!v || v === '') p.delete(k)
      else p.set(k, v)
    })
    setSearchParams(p, { replace: true })
  }

  function load() {
    setLoading(true)
    setError('')
    const role = tab === 'all' ? undefined : tab === 'workers' ? 'worker' : 'employer'
    getUsers({ role, q, page, limit: 15 })
      .then((resp) => {
        setUsers(resp?.users || resp?.data || resp || [])
        setTotalPages(Number(resp?.pages || resp?.pagination?.totalPages || resp?.totalPages || 1))
        setTotalItems(Number(resp?.pagination?.total || resp?.totalItems || resp?.total || 0))
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, q, page])

  function act(u, type) {
    setBusy(u._id)
    const payload = {}
    if (type === 'suspend') payload.status = 'suspended'
    if (type === 'activate') payload.status = 'active'
    if (type === 'ban') payload.status = 'banned'
    if (type === 'verify') payload.verified = true
    if (type === 'unverify') payload.verified = false
    if (type === 'role-worker') payload.role = 'worker'
    if (type === 'role-employer') payload.role = 'employer'

    updateUser(u._id, payload)
      .then(() => {
        showToast('यूज़र अपडेट हो गया।', 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  const tabs = [
    { key: 'all', label: 'सभी' },
    { key: 'workers', label: 'मज़दूर' },
    { key: 'employers', label: 'नियोक्ता' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">यूज़र प्रबंधन</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => updateParams({ tab: t.key, page: '' })}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${
                tab === t.key ? 'bg-roz-orange text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault()
            updateParams({ q: e.target.elements.q.value, page: '' })
          }}
        >
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="नाम, मोबाइल या ईमेल से खोजें…"
            className="input pl-10"
          />
        </form>
      </div>

      {loading ? (
        <RowSkeleton count={10} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : users.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">यूज़र</th>
                <th className="px-4 py-3">भूमिका</th>
                <th className="px-4 py-3">स्थिति</th>
                <th className="px-4 py-3">सत्यापन</th>
                <th className="px-4 py-3 text-right">कार्य</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{u.name}</p>
                    <p className="text-xs text-slate-400">{u.email} · {u.mobile}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${ROLE_BADGE[u.role] || 'bg-slate-100 text-slate-600'}`}>
                      {u.role === 'worker' ? 'मज़दूर' : u.role === 'employer' ? 'नियोक्ता' : u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {u.status === 'active' ? (
                      <span className="badge bg-emerald-100 text-emerald-700">सक्रिय</span>
                    ) : u.status === 'suspended' ? (
                      <span className="badge bg-amber-100 text-amber-700">निलंबित</span>
                    ) : u.status === 'banned' ? (
                      <span className="badge bg-red-100 text-red-700">प्रतिबंधित</span>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-600">{u.status}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {u.verified ? (
                      <span className="badge bg-blue-100 text-roz-blue">
                        <ShieldCheck className="h-3 w-3" /> सत्यापित
                      </span>
                    ) : (
                      <span className="badge bg-slate-100 text-slate-500">सत्यापित नहीं</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-1.5" title="कार्य करें">
                      {u.status !== 'suspended' && u.status !== 'banned' ? (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'suspend')}
                          className="btn-ghost btn-sm"
                          title="निलंबित करें"
                        >
                          <PauseCircle className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'activate')}
                          className="btn-ghost btn-sm"
                          title="सक्रिय करें"
                        >
                          <PlayCircle className="h-4 w-4" />
                        </button>
                      )}
                      {u.status !== 'banned' ? (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'ban')}
                          className="btn-ghost btn-sm text-red-600"
                          title="प्रतिबंधित करें"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      ) : null}
                      {u.verified ? (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'unverify')}
                          className="btn-ghost btn-sm"
                          title="सत्यापन हटाएं"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'verify')}
                          className="btn-ghost btn-sm text-roz-blue"
                          title="सत्यापित करें"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </button>
                      )}
                      {u.role === 'worker' ? (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'role-employer')}
                          className="btn-ghost btn-sm"
                          title="नियोक्ता बनाएं"
                        >
                          <UserCog className="h-4 w-4" />
                        </button>
                      ) : u.role === 'employer' ? (
                        <button
                          type="button"
                          disabled={busy === u._id}
                          onClick={() => act(u, 'role-worker')}
                          className="btn-ghost btn-sm"
                          title="मज़दूर बनाएं"
                        >
                          <UserCog className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={Users} title="कोई यूज़र नहीं मिला" text="खोज बदलकर देखें।" />
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateParams({ page: String(page - 1) })}
            className="btn-outline btn-sm"
          >
            पिछला
          </button>
          <span className="text-sm text-slate-500">
            पृष्ठ {page} / {totalPages} · {totalItems}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => updateParams({ page: String(page + 1) })}
            className="btn-outline btn-sm"
          >
            अगला
          </button>
        </div>
      ) : null}
    </div>
  )
}