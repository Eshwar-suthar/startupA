import { Link } from 'react-router-dom'
import { PackageOpen } from 'lucide-react'

export default function EmptyState({
  icon: Icon = PackageOpen,
  title = 'कुछ नहीं मिला',
  text = 'अभी तक कोई डेटा उपलब्ध नहीं है।',
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-4">
      <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <Icon className="h-10 w-10" />
      </div>
      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{text}</p>
      {(actionLabel && actionTo) || (actionLabel && onAction) ? (
        actionTo ? (
          <Link to={actionTo} className="btn-primary mt-5">
            {actionLabel}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className="btn-primary mt-5">
            {actionLabel}
          </button>
        )
      ) : null}
    </div>
  )
}
