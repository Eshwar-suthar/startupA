import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  HardHat,
  Building2,
  Briefcase,
  FileText,
  CalendarCheck,
  CreditCard,
  IndianRupee,
  Coins,
  ArrowRight,
} from 'lucide-react'
import { stats, getCharts } from '../../services/admin.js'
import { formatINR } from '../../utils/format.js'
import StatCard from '../../components/StatCard.jsx'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'

function BarChart({ labels, data, accent = 'bg-roz-orange', height = 120, format = (v) => v }) {
  const max = Math.max(...data, 1)
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {labels.map((l, i) => (
        <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
          <div
            className={`w-full rounded-t ${accent} group-hover:opacity-80`}
            style={{ height: `${Math.max((data[i] / max) * 100, data[i] > 0 ? 4 : 0)}%` }}
            title={`${l}: ${format(data[i])}`}
          />
        </div>
      ))}
    </div>
  )
}

function ChartCard({ title, icon: Icon, labels, data, accent, format, footer }) {
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Icon className="h-4 w-4 text-roz-orange" /> {title}
        </h3>
        {footer}
      </div>
      <div className="mt-4">
        <BarChart labels={labels} data={data} accent={accent} format={format} />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-slate-400">
        {labels.filter((_, i) => i % 5 === 0).map((l) => <span key={l}>{l}</span>)}
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [charts, setCharts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    Promise.all([stats(), getCharts()])
      .then(([s, c]) => {
        setData(s?.stats || s?.data || s)
        setCharts(c?.charts || c?.data || c)
      })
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
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RowSkeleton count={4} />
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
    { icon: FileText, label: 'आवेदन', value: data?.applications, accent: 'roz-blue', to: '/admin/applications' },
    { icon: CalendarCheck, label: 'बुकिंग्स', value: data?.bookings, accent: 'amber', to: '/admin/bookings' },
    { icon: CreditCard, label: 'भुगतान', value: data?.payments, accent: 'red', to: '/admin/payments' },
    { icon: Coins, label: 'RozCoins (खरीद)', value: data?.totalCoinsPurchased ?? 0, accent: 'amber', to: '/admin/rozcoins' },
  ]

  const revenueCards = [
    { label: 'आज', value: data?.revenueToday },
    { label: 'इस सप्ताह', value: data?.revenueWeek },
    { label: 'इस महीने', value: data?.revenueMonth },
    { label: 'कुल', value: data?.revenue },
  ]

  const coinMeta = [
    { label: 'खरीद', value: data?.totalCoinsPurchased ?? 0, cls: 'text-emerald-600' },
    { label: 'कमाई', value: data?.totalCoinsEarned ?? 0, cls: 'text-green-600' },
    { label: 'खर्च', value: data?.totalCoinsUsed ?? 0, cls: 'text-red-600' },
    { label: 'रिफंड', value: data?.totalCoinsRefunded ?? 0, cls: 'text-purple-600' },
    { label: 'समायोजन', value: data?.totalCoinsAdjustments ?? 0, cls: 'text-orange-600' },
  ]

  const activeJobs = data?.activeJobs ?? data?.jobs ?? 0
  const activeBookings = data?.activeBookings ?? 0
  const completedJobs = data?.completedJobs ?? 0

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">एडमिन डैशबोर्ड</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to}>
            <StatCard icon={c.icon} label={c.label} value={c.value} accent={c.accent} />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {revenueCards.map((r) => (
          <div key={r.label} className="card p-4">
            <p className="text-sm text-slate-500 dark:text-slate-400">{r.label} रेवेन्यू</p>
            <p className="mt-0.5 text-xl font-extrabold text-slate-900 dark:text-slate-100">{formatINR(r.value)}</p>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Coins className="h-4 w-4 text-roz-orange" /> RozCoins सारांश
        </h3>
        <div className="mt-3 flex flex-wrap gap-3">
          {coinMeta.map((c) => (
            <div key={c.label} className={`rounded-xl bg-slate-50 px-4 py-2 dark:bg-slate-800`}>
              <p className="text-xs text-slate-500 dark:text-slate-400">{c.label}</p>
              <p className={`text-lg font-extrabold ${c.cls}`}>{c.value}</p>
            </div>
          ))}
          <div className="rounded-xl bg-slate-50 px-4 py-2 dark:bg-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">कुल लेन-देन</p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{data?.totalCoinTransactions ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="नए यूज़र (30 दिन)" icon={Users} labels={charts?.users?.labels || []} data={charts?.users?.data || []} accent="bg-sky-500" footer={<span className="text-xs font-semibold text-slate-400">{data?.users} कुल</span>} />
        <ChartCard title="काम के पोस्ट (30 दिन)" icon={Briefcase} labels={charts?.jobs?.labels || []} data={charts?.jobs?.data || []} accent="bg-roz-orange" footer={<span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{activeJobs} सक्रिय</span>} />
        <ChartCard title="आवेदन (30 दिन)" icon={FileText} labels={charts?.applications?.labels || []} data={charts?.applications?.data || []} accent="bg-roz-blue" footer={<span className="text-xs font-semibold text-slate-400">{data?.applications} कुल</span>} />
        <ChartCard title="रेवेन्यू (₹, 30 दिन)" icon={IndianRupee} labels={charts?.revenue?.labels || []} data={charts?.revenue?.data || []} accent="bg-emerald-500" format={(v) => formatINR(v)} footer={
          <span className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="badge bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">{activeBookings} चालू बुकिंग्स</span>
            <span className="badge bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">{completedJobs} पूर्ण</span>
          </span>
        } />
        <ChartCard title="RozCoins जारी (30 दिन)" icon={Coins} labels={charts?.coins?.labels || []} data={charts?.coins?.issued || []} accent="bg-emerald-500" />
        <ChartCard title="RozCoins खर्च (30 दिन)" icon={Coins} labels={charts?.coins?.labels || []} data={charts?.coins?.used || []} accent="bg-red-500" />
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">स्वागत है, एडमिन 👋</h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          यहाँ से आप यूज़र, काम, RozCoins, बुकिंग्स और भुगतान प्रबंधित कर सकते हैं।
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { to: '/admin/rozcoins', label: 'RozCoins' },
            { to: '/admin/applications', label: 'आवेदन अनुमोदन' },
            { to: '/admin/reports', label: 'रिपोर्ट्स' },
            { to: '/admin/settings', label: 'सेटिंग्स' },
          ].map((l) => (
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