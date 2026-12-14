import { AlertTriangle, RotateCw } from 'lucide-react'

export default function ErrorState({
  title = 'कुछ समस्या हुई',
  message = 'डेटा लोड नहीं हो सका। कृपया दोबारा कोशिश करें।',
  onRetry,
}) {
  return (
    <div className="state-panel">
      <div className="mb-4 rounded-2xl bg-red-50 p-4 text-red-600 ring-1 ring-inset ring-red-600/10 dark:bg-red-950/60 dark:text-red-400 dark:ring-red-400/20">
        <AlertTriangle className="h-10 w-10" />
      </div>
      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="muted mt-1 max-w-md">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-outline mt-5">
          <RotateCw className="h-4 w-4" />
          फिर से कोशिश करें
        </button>
      ) : null}
    </div>
  )
}
