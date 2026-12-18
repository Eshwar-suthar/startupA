import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase,
  FileText,
  CalendarCheck,
  Bell,
  ArrowRight,
  HardHat,
  Building2,
  BadgeCheck,
} from 'lucide-react'
import { getJobs, myJobs, myApplications } from '../services/jobs.js'
import { myBookings } from '../services/bookings.js'
import { getNotifications } from '../services/notifications.js'
import { getWallet } from '../services/wallet.js'
import { formatINR, timeAgo } from '../utils/format.js'
import { statusBadge } from '../utils/status.js'
import StatCard from '../components/StatCard.jsx'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'

export default function Dashboard() {
  const { user } = useAuth()
  const isEmployer = user?.role === 'employer'

  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recent, setRecent] = useState([])
  const [recentType, setRecentType] = useState('jobs')
  const [notifications, setNotifications] = useState([])
  const [coinBalance, setCoinBalance] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    const jobsP = isEmployer ? myJobs({ limit: 3 }) : getJobs({ limit: 1, status: 'approved' })
    const appP = myApplications({ limit: isEmployer ? 1 : 3 })
    const bookingsP = myBookings({ limit: 1 })
    const notifP = getNotifications({ limit: 5 })

    Promise.allSettled([jobsP, appP, bookingsP, notifP])
      .then(([jobsR, appsR, bookingsR, notifR]) => {
        const s = {}
        const jobsData = jobsR.status === 'fulfilled' ? jobsR.value : {}
        const jobsList = jobsData?.jobs || jobsData?.data || []
        const totalJobs = Number(jobsData?.pagination?.total || jobsData?.totalItems || jobsData?.total || 0)

        if (isEmployer) {
          s.totalJobs = totalJobs
          s.totalApps = Number(
            appsR.status === 'fulfilled'
              ? appsR.value?.pagination?.total || appsR.value?.totalItems || appsR.value?.total || 0
              : 0,
          )
          s.activeBookings = Number(
            bookingsR.status === 'fulfilled'
              ? bookingsR.value?.pagination?.total || bookingsR.value?.totalItems || bookingsR.value?.total || 0
              : 0,
          )
          setRecent(jobsList.slice(0, 3))
          setRecentType('jobs')
        } else {
          s.totalJobs = totalJobs
          s.totalApps = Number(
            appsR.status === 'fulfilled'
              ? appsR.value?.pagination?.total || appsR.value?.totalItems || appsR.value?.total || 0
              : 0,
          )
          s.activeBookings = Number(
            bookingsR.status === 'fulfilled'
              ? bookingsR.value?.pagination?.total || bookingsR.value?.totalItems || bookingsR.value?.total || 0
              : 0,
          )
          const appList = appsR.status === 'fulfilled' ? appsR.value?.applications || appsR.value?.data || [] : []
          setRecent(appList.slice(0, 3))
          setRecentType('applications')
        }
        setStats(s)

        if (notifR.status === 'fulfilled') {
          setNotifications(
            (notifR.value?.notifications || notifR.value?.data || []).slice(0, 5),
          )
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmployer])

  const workerStats = [
    { icon: Briefcase, label: 'उपलब्ध काम', value: stats.totalJobs, accent: 'roz-orange' },
    { icon: FileText, label: 'मेरे आवेदन', value: stats.totalApps, accent: 'roz-blue' },
    { icon: CalendarCheck, label: 'सक्रिय बुकिंग्स', value: stats.activeBookings, accent: 'green' },
  ]

  const employerStats = [
    { icon: Briefcase, label: 'मेरे काम', value: stats.totalJobs, accent: 'roz-orange' },
    { icon: FileText, label: 'आवेदन', value: stats.totalApps, accent: 'roz-blue' },
    { icon: CalendarCheck, label: 'सक्रिय बुकिंग्स', value: stats.activeBookings, accent: 'green' },
  ]

  const coinCard = { icon: Coins, label: t('coinBalance'), value: coinBalance, accent: 'amber', to: '/coins' }
  const statCards = isEmployer ? [...employerStats, coinCard] : [...workerStats, coinCard]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="section-title">
            नमस्ते, {user?.name} 👋
          </h1>
          <p className="muted mt-1 flex items-center gap-1.5">
            {isEmployer ? (
              <>
                <Building2 className="h-4 w-4 text-roz-blue" /> नियोक्ता
              </>
            ) : (
              <>
                <HardHat className="h-4 w-4 text-roz-orange" /> मज़दूर
              </>
            )}
            {user?.isVerified ? (
                <span className="badge badge-info">
                <BadgeCheck className="h-3 w-3" /> सत्यापित
              </span>
            ) : null}
          </p>
        </div>
        {isEmployer ? (
          <Link to="/jobs/new" className="btn-primary">
            नया काम पोस्ट करें
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link to="/jobs" className="btn-primary">
            काम खोजें
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {loading ? (
        <RowSkeleton count={4} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {statCards.map((sc) => (
            <StatCard key={sc.label} {...sc} />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {isEmployer ? 'हाल के काम' : 'हाल के आवेदन'}
            </h2>
          </div>
          <div className="mt-4">
            <RecentList
              type={recentType}
              items={recent}
              loading={loading}
              error={error}
              onRetry={load}
            />
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">हाल की सूचनाएं</h2>
            <Link to="/notifications" className="btn-ghost btn-sm">
              सभी देखें <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4">
            {loading ? (
              <RowSkeleton count={3} />
            ) : notifications.length ? (
              <ul className="space-y-2">
                {notifications.map((n) => (
                  <li key={n._id} className="list-row flex items-start gap-3">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-roz-orange dark:bg-orange-950/50 dark:text-orange-300">
                      <Bell className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{n.title || n.message || 'सूचना'}</p>
                      <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{timeAgo(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Bell}
                title="कोई सूचना नहीं"
                text="जब कोई नई सूचना आएगी तो यहाँ दिखाई देगी।"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function RecentList({ type, items, loading, error, onRetry }) {
  if (loading) return <RowSkeleton count={3} />
  if (error)
    return <ErrorState message={error} onRetry={onRetry} />
  if (!items.length)
    return (
      <EmptyState
        title={type === 'jobs' ? 'कोई काम नहीं' : 'कोई आवेदन नहीं'}
        text={
          type === 'jobs'
            ? 'आपने अभी कोई काम पोस्ट नहीं किया।'
            : 'आपने अभी किसी काम पर आवेदन नहीं किया।'
        }
      />
    )

  if (type === 'jobs') {
    return (
      <ul className="space-y-2">
        {items.map((j) => {
          const st = statusBadge('job', j.status)
          return (
            <li key={j._id} className="list-row">
              <div className="flex items-center justify-between gap-2">
                <Link to={`/jobs/${j._id}`} className="font-semibold text-slate-800 dark:text-slate-100 hover:text-roz-orange">
                  {j.title}
                </Link>
                <span className={`badge shrink-0 ${st.cls}`}>{st.label}</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatINR(j.price)} · {timeAgo(j.createdAt)}</p>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <ul className="space-y-2">
      {items.map((a) => {
        const st = statusBadge('application', a.status)
        return (
          <li key={a._id} className="list-row">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {a.job?.title || 'काम'}
              </span>
              <span className={`badge shrink-0 ${st.cls}`}>{st.label}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {a.job?.price ? formatINR(a.job.price) : ''} · {timeAgo(a.createdAt)}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
