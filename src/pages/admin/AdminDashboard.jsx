import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  HardHat,
  Building2,
  Briefcase,
  CalendarCheck,
  ArrowRight,
  Eye,
  UserCheck,
  CalendarDays,
  Coins,
  Search,
  PlusCircle,
  MinusCircle,
  RefreshCw,
} from 'lucide-react'
import { stats, getUserWallets, adjustUserCoins } from '../../services/admin.js'
import { getAdminAnalytics } from '../../services/analytics.js'
import StatCard from '../../components/StatCard.jsx'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useLanguage } from '../../context/LanguageContext.jsx'

export default function AdminDashboard() {
  const { showToast } = useToast()
  const { t } = useLanguage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [analytics, setAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)

  const [walletUsers, setWalletUsers] = useState([])
  const [walletLoading, setWalletLoading] = useState(true)
  const [walletError, setWalletError] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')

  // per-user adjustment form state
  const [amounts, setAmounts] = useState({})
  const [reasons, setReasons] = useState({})
  const [busyKey, setBusyKey] = useState('') // `${userId}:add|deduct`

  function loadStats() {
    setLoading(true)
    setError('')
    stats()
      .then((s) => setData(s?.stats || s?.data || s))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  function loadAnalytics() {
    setAnalyticsLoading(true)
    getAdminAnalytics()
      .then((r) => setAnalytics(r?.stats || r))
      .catch(() => setAnalytics(null))
      .finally(() => setAnalyticsLoading(false))
  }

  function loadWallets(q = search) {
    setWalletLoading(true)
    setWalletError('')
    getUserWallets({ search: q || undefined, limit: 50 })
      .then((r) => setWalletUsers(r?.users || []))
      .catch((e) => setWalletError(e.message))
      .finally(() => setWalletLoading(false))
  }

  useEffect(() => {
    loadStats()
    loadAnalytics()
    loadWallets('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function onSearch(e) {
    e.preventDefault()
    const q = searchInput.trim()
    setSearch(q)
    loadWallets(q)
  }

  function setAmount(userId, val) {
    setAmounts((prev) => ({ ...prev, [userId]: val }))
  }
  function setReason(userId, val) {
    setReasons((prev) => ({ ...prev, [userId]: val }))
  }

  async function handleAdjust(user, action) {
    const raw = amounts[user._id]
    const amount = Number(raw)
    if (!Number.isInteger(amount) || amount <= 0) {
      showToast(t('invalidAmount'), 'error')
      return
    }
    if (action === 'deduct' && amount > (user.wallet?.balance ?? 0)) {
      showToast(`${t('cannotDeduct')} (${user.wallet?.balance ?? 0})`, 'error')
      return
    }

    const key = `${user._id}:${action}`
    setBusyKey(key)
    try {
      const res = await adjustUserCoins(user._id, {
        action,
        amount,
        reason: (reasons[user._id] || '').trim(),
      })
      // Update local row with new balance
      setWalletUsers((prev) =>
        prev.map((u) =>
          u._id === user._id
            ? { ...u, wallet: { ...u.wallet, ...res.wallet } }
            : u,
        ),
      )
      setAmounts((prev) => ({ ...prev, [user._id]: '' }))
      setReasons((prev) => ({ ...prev, [user._id]: '' }))
      showToast(res?.message || t('walletUpdated'), 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update coins', 'error')
    } finally {
      setBusyKey('')
    }
  }

  const cards = [
    { icon: Users, label: t('totalUsers'), value: data?.users, accent: 'roz-blue', to: '/admin/users' },
    { icon: HardHat, label: t('workers'), value: data?.workers, accent: 'roz-orange', to: '/admin/users?tab=workers' },
    { icon: Building2, label: t('employers'), value: data?.employers, accent: 'green', to: '/admin/users?tab=employers' },
    { icon: Briefcase, label: t('totalJobs'), value: data?.jobs, accent: 'slate', to: '/admin/jobs' },
    { icon: CalendarCheck, label: t('totalBookings'), value: data?.bookings, accent: 'amber', to: '/admin/bookings' },
  ]

  const quickLinks = [
    { to: '/admin/users', label: t('users') },
    { to: '/admin/jobs', label: t('jobs') },
    { to: '/admin/applications', label: t('applications') },
    { to: '/admin/bookings', label: t('bookings') },
    { to: '/admin/coin-requests', label: t('coinRequests') },
    { to: '/admin/categories', label: t('categories') },
    { to: '/admin/settings', label: t('settings') },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">{t('adminDashboard')}</h1>
        <button
          type="button"
          onClick={() => { loadStats(); loadAnalytics(); loadWallets(search); }}
          className="btn-outline btn-sm"
        >
          <RefreshCw className="h-4 w-4" /> {t('refresh')}
        </button>
      </div>

      {/* Platform stats */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <RowSkeleton count={5} />
        </div>
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={loadStats} /></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {cards.map((c) => (
            <Link key={c.label} to={c.to}>
              <StatCard icon={c.icon} label={c.label} value={c.value} accent={c.accent} />
            </Link>
          ))}
        </div>
      )}

      {/* Visitor Analytics */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('visitorAnalytics')}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t('visitorAnalyticsSub')}
            </p>
          </div>
          <button type="button" onClick={loadAnalytics} className="btn-ghost btn-sm">
            <RefreshCw className="h-4 w-4" /> {t('refresh')}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-roz-blue dark:bg-blue-950/50 dark:text-blue-300">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('totalVisits')}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {analyticsLoading ? '—' : (analytics?.totalVisits ?? 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('uniqueVisitors')}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {analyticsLoading ? '—' : (analytics?.uniqueVisitors ?? 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-roz-orange dark:bg-orange-950/50 dark:text-orange-300">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t('todaysVisits')}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {analyticsLoading ? '—' : (analytics?.todayVisits ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
          {t('analyticsNote')}
        </p>
      </section>

      {/* Coin Management */}
      <section className="card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
              <Coins className="h-5 w-5 text-roz-orange" /> {t('coinManagement')}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t('coinManagementSub')}
            </p>
          </div>
          <form onSubmit={onSearch} className="flex w-full max-w-md gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-9"
                placeholder={t('searchUsersPlaceholder')}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-secondary">{t('search')}</button>
          </form>
        </div>

        <div className="mt-4">
          {walletLoading ? (
            <RowSkeleton count={5} />
          ) : walletError ? (
            <ErrorState message={walletError} onRetry={() => loadWallets(search)} />
          ) : walletUsers.length === 0 ? (
            <EmptyState
              icon={Coins}
              title={t('noUsersFound')}
              text={search ? t('noUsersFoundSub') : t('noUsersYet')}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-3 py-3">{t('user')}</th>
                    <th className="px-3 py-3">{t('role')}</th>
                    <th className="px-3 py-3">{t('balance')}</th>
                    <th className="px-3 py-3">{t('adjustCoins')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {walletUsers.map((u) => {
                    const bal = u.wallet?.balance ?? 0
                    const amt = amounts[u._id] ?? ''
                    const reason = reasons[u._id] ?? ''
                    const addBusy = busyKey === `${u._id}:add`
                    const deductBusy = busyKey === `${u._id}:deduct`
                    return (
                      <tr key={u._id} className="align-top">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-roz-blue text-sm font-bold text-white">
                              {(u.name || '?').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{u.name}</p>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email || u.mobile || '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="badge badge-neutral capitalize">{u.role}</span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1 font-bold text-roz-orange dark:bg-orange-950/40 dark:text-orange-300">
                            <Coins className="h-4 w-4" />
                            <span className="tabular-nums">{bal}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                inputMode="numeric"
                                className="input h-9 w-28"
                                placeholder={t('amount')}
                                value={amt}
                                onChange={(e) => setAmount(u._id, e.target.value)}
                              />
                              <button
                                type="button"
                                disabled={addBusy || deductBusy}
                                onClick={() => handleAdjust(u, 'add')}
                                className="btn-primary btn-sm"
                                title="Add coins"
                              >
                                <PlusCircle className="h-4 w-4" />
                                {addBusy ? t('adding') : t('add')}
                              </button>
                              <button
                                type="button"
                                disabled={addBusy || deductBusy}
                                onClick={() => handleAdjust(u, 'deduct')}
                                className="btn-danger btn-sm"
                                title="Deduct coins"
                              >
                                <MinusCircle className="h-4 w-4" />
                                {deductBusy ? t('deducting') : t('deduct')}
                              </button>
                            </div>
                            <input
                              type="text"
                              className="input h-9 max-w-xs"
                              placeholder={t('reasonOptional')}
                              value={reason}
                              onChange={(e) => setReason(u._id, e.target.value)}
                              maxLength={300}
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Quick links */}
      <div className="card p-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('quickLinks')}</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t('quickLinksSub')}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {quickLinks.map((l) => (
            <Link key={l.to} to={l.to} className="btn-outline">
              {l.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
