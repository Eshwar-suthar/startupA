export default function StatCard({ icon: Icon, label, value, sub, accent = 'roz-orange' }) {
  const accentMap = {
    'roz-orange': 'bg-orange-50 text-roz-orange dark:bg-orange-950/50 dark:text-orange-300',
    'roz-blue': 'bg-blue-50 text-roz-blue dark:bg-blue-950/50 dark:text-blue-300',
    green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    red: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }
  return (
    <div className="card card-interactive flex items-start gap-4 p-5">
      <div className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentMap[accent] || accentMap['roz-orange']}`}>
        {Icon ? <Icon className="h-6 w-6" /> : null}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-1 truncate text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
          {value ?? '—'}
        </p>
        {sub ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p> : null}
      </div>
    </div>
  )
}
