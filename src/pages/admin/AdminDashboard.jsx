import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, HardHat, Building2, Briefcase, CalendarCheck, ArrowRight } from 'lucide-react'
import { stats } from '../../services/admin.js'
import StatCard from '../../components/StatCard.jsx'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    stats()
      .then((s) => setData(s?.stats || s?.data || s))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  if (loading)
    return (
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">एडमिन डैशबोर्ड</h1>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <RowSkeleton count={5} />
        </div>
      </div>
    )
  if (error)
    return (
      <div className="card">
        <ErrorState message={error} onRetry={load} />
      </div>
    )

  const cards = [
    { icon: Users, label: 'कुल यूज़र', value: data?.users, accent: 'roz-blue', to: '/admin/users' },
    { icon: HardHat, label: 'मज़दूर', value: data?.workers, accent: 'roz-orange', to: '/admin/users?tab=workers' },
    { icon: Building2, label: 'नियोक्ता', value: data?.employers, accent: 'green', to: '/admin/users?tab=employers' },
    { icon: Briefcase, label: 'कुल काम', value: data?.jobs, accent: 'slate', to: '/admin/jobs' },
    { icon: CalendarCheck, label: 'बुकिंग', value: data?.bookings, accent: 'amber', to: '/admin/bookings' },
  ]

  const quickLinks = [
    { to: '/admin/users', label: 'यूज़र' },
    { to: '/admin/jobs', label: 'काम' },
    { to: '/admin/applications', label: 'आवेदन' },
    { to: '/admin/bookings', label: 'बुकिंग' },
    { to: '/admin/categories', label: 'श्रेणियाँ' },
    { to: '/admin/settings', label: 'सेटिंग्स' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">एडमिन डैशबोर्ड</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => (
          <Link key={c.label} to={c.to}>
            <StatCard icon={c.icon} label={c.label} value={c.value} accent={c.accent} />
          </Link>
        ))}
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">स्वागत है, एडमिन</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          यहाँ से आप यूज़र, काम, आवेदन, बुकिंग, श्रेणियाँ और सेटिंग्स प्रबंधित कर सकते हैं।
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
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
