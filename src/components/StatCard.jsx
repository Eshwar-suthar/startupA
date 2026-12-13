export default function StatCard({ icon: Icon, label, value, sub, accent = 'roz-orange' }) {
  const accentMap = {
    'roz-orange': 'bg-orange-50 text-roz-orange dark:bg-orange-950/60',
    'roz-blue': 'bg-blue-50 text-roz-blue dark:bg-blue-950/60',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    red: 'bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400',
    slate: 'bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={`rounded-xl p-3 ${accentMap[accent] || accentMap['roz-orange']}`}>
        {Icon ? <Icon className="h-6 w-6" /> : null}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          {value ?? '—'}
        </p>
        {sub ? <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{sub}</p> : null}
      </div>
    </div>
  )
}
