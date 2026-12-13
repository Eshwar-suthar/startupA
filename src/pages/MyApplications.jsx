import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, MapPin, IndianRupee } from 'lucide-react'
import { myApplications } from '../services/jobs.js'
import { formatINR, formatDate } from '../utils/format.js'
import { statusBadge } from '../utils/status.js'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function MyApplications() {
  const [apps, setApps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    myApplications()
      .then((resp) => setApps(resp?.applications || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">मेरे आवेदन</h1>

      {loading ? (
        <RowSkeleton count={6} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : apps.length ? (
        <div className="card divide-y divide-slate-100">
          {apps.map((a) => {
            const st = statusBadge('application', a.status)
            const job = a.job || {}
            return (
              <div key={a._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/jobs/${job._id}`} className="font-bold text-slate-800 dark:text-slate-100 hover:text-roz-orange">
                      {job.title || 'काम'}
                    </Link>
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                    {job.price ? (
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee className="h-3 w-3" /> {formatINR(job.price)}
                      </span>
                    ) : null}
                    {job.location ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {job.location}
                      </span>
                    ) : null}
                    <span>आवेदन: {formatDate(a.createdAt)}</span>
                  </p>
                </div>
                {a.status === 'accepted' && job._id ? (
                  <Link to={`/jobs/${job._id}`} className="btn-secondary btn-sm shrink-0">
                    काम की जानकारी देखें
                  </Link>
                ) : a.status === 'pending' && job._id ? (
                  <Link to={`/jobs/${job._id}`} className="btn-outline btn-sm shrink-0">
                    विवरण देखें
                  </Link>
                ) : null}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={FileText}
            title="कोई आवेदन नहीं"
            text="आपने अभी किसी काम पर आवेदन नहीं किया। नए काम खोजें और आवेदन करें।"
            actionLabel="काम खोजें"
            actionTo="/jobs"
          />
        </div>
      )}
    </div>
  )
}
