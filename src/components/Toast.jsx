import { CheckCircle2, Info, XCircle, AlertTriangle, X } from 'lucide-react'
import { useToast } from '../context/ToastContext.jsx'

const styles = {
  success: 'border-emerald-200 text-emerald-800',
  error: 'border-red-200 text-red-800',
  info: 'border-blue-200 text-blue-800',
  warning: 'border-amber-200 text-amber-800',
}

const icons = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
}

export default function Toast() {
  const { toasts, dismiss } = useToast()
  if (!toasts.length) return null

  return (
    <div
      className="fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      role="region"
      aria-live="polite"
      aria-label="सूचना"
    >
      {toasts.map((t) => {
        const Icon = icons[t.type] || Info
        const style = styles[t.type] || styles.info
        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-lg ${style}`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1 text-sm font-medium">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="बंद करें"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}