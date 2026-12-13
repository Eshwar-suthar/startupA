import { Link } from 'react-router-dom'
import {
  MapPin,
  Clock,
  IndianRupee,
  User,
  ArrowRight,
} from 'lucide-react'
import { formatINR, formatDateTime } from '../utils/format.js'
import { statusBadge } from '../utils/status.js'

export default function JobCard({ job }) {
  if (!job) return null
  const st = statusBadge('job', job.status)
  // The API exposes a single `skill` string; older records may carry `skills`.
  const skillList = Array.isArray(job.skills)
    ? job.skills
    : String(job.skill || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

  return (
    <article className="card flex flex-col p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span className="badge border border-orange-100 bg-orange-50 text-roz-orange dark:border-orange-900 dark:bg-orange-950 dark:text-orange-300">
          {job.category?.name || job.category || 'सामान्य'}
        </span>
        {job.status ? <span className={`badge ${st.cls}`}>{st.label}</span> : null}
      </div>

      <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 dark:text-slate-100">
        <Link to={`/jobs/${job._id}`} className="hover:text-roz-orange">
          {job.title}
        </Link>
      </h3>

      <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">{job.description}</p>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1 capitalize">
          <IndianRupee className="h-4 w-4 text-roz-orange" />
          <strong className="text-slate-900 dark:text-slate-100">{formatINR(job.price)}</strong>
          {job.unit ? <span className="text-slate-400 dark:text-slate-500">/{job.unit}</span> : null}
        </span>
        {job.location ? (
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-roz-blue" />
            {job.location}
          </span>
        ) : null}
        {job.startTime ? (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-4 w-4 text-roz-blue" />
            {formatDateTime(job.startTime)}
          </span>
        ) : null}
      </div>

      {skillList.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {skillList.slice(0, 3).map((s, i) => (
            <span key={`${s}-${i}`} className="badge bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {s}
            </span>
          ))}
        </div>
      ) : null}

      {job.employer ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <User className="h-3.5 w-3.5" />
          {job.employer.name}
          {job.employer.mobile ? (
            <span className="text-slate-400 dark:text-slate-500"> · {job.employer.mobile}</span>
          ) : null}
        </p>
      ) : null}

      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Link to={`/jobs/${job._id}`} className="btn-outline btn-sm flex-1">
          विवरण देखें
        </Link>
        <Link
          to={`/jobs/${job._id}?apply=1`}
          className="btn-primary btn-sm flex-1"
        >
          आवेदन करें
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  )
}
