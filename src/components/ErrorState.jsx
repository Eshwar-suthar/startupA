import { AlertTriangle, RotateCw } from 'lucide-react'

export default function ErrorState({
  title = 'कुछ समस्या हुई',
  message = 'डेटा लोड नहीं हो सका। कृपया दोबारा कोशिश करें।',
  onRetry,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-4">
      <div className="mb-4 rounded-2xl bg-red-50 p-4 text-red-500 dark:bg-red-950">
        <AlertTriangle className="h-10 w-10" />
      </div>
      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-outline mt-5">
          <RotateCw className="h-4 w-4" />
          फिर से कोशिश करें
        </button>
      ) : null}
    </div>
  )
}
