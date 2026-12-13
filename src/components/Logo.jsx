import { Link } from 'react-router-dom'

export default function Logo({ className = 'h-8 w-8' }) {
  return (
    <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="RozWork होम">
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-roz-orange text-white font-extrabold ${className}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[60%] w-[60%]"
          aria-hidden="true"
        >
          <path d="M10 20v-6h4v6" />
          <path d="M5 20V10a1 1 0 0 1 .5-.9l6-3.5a1 1 0 0 1 1 0l6 3.5a1 1 0 0 1 .5.9v10" />
          <path d="M3 20h18" />
        </svg>
      </span>
      <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
        Roz<span className="text-roz-orange">Work</span>
      </span>
    </Link>
  )
}
