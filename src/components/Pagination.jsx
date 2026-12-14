import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ page, totalPages, totalItems, onChange }) {
  if (!totalPages || totalPages <= 1) {
    return totalItems > 0 ? (
      <p className="muted mt-6 text-center">
        कुल {totalItems} परिणाम
      </p>
    ) : null
  }

  const pages = []
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, start + 4)
  for (let i = start; i <= end; i++) pages.push(i)

  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <nav
        className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-soft dark:border-slate-800 dark:bg-slate-900"
        aria-label="पृष्ठ"
      >
        <button
          type="button"
          className="btn-ghost btn-sm disabled:opacity-40"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          aria-label="पिछला पृष्ठ"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
              p === page
                ? 'bg-roz-orange text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
            aria-current={p === page ? 'page' : undefined}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          className="btn-ghost btn-sm disabled:opacity-40"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          aria-label="अगला पृष्ठ"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
      <p className="muted">
        पृष्ठ {page} / {totalPages} · कुल {totalItems} परिणाम
      </p>
    </div>
  )
}