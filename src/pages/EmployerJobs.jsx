import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, IndianRupee, Building2, Briefcase, Clock, Send } from 'lucide-react'
import { getJobs } from '../services/jobs.js'
import { getWorkerProfile } from '../services/workers.js'
import { formatINR, formatDateTime } from '../utils/format.js'
import { FullPageSpinner } from '../components/Spinner.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ApplyJobModal from '../components/ApplyJobModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function EmployerJobs() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [employer, setEmployer] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedJob, setSelectedJob] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    Promise.allSettled([getWorkerProfile(id), getJobs({ employer: id, limit: 50 })])
      .then(([empR, jobsR]) => {
        setEmployer(empR.status === 'fulfilled' ? empR.value?.user || empR.value?.data || empR.value : null)
        setJobs(jobsR.status === 'fulfilled' ? jobsR.value?.jobs || jobsR.value?.data || jobsR.value || [] : [])
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  function openApply(job) {
    if (!user) {
      navigate('/login', { state: { from: `/employers/${id}` } })
      return
    }
    if (user.role !== 'worker') return
    setSelectedJob(job)
  }

  if (loading) return <FullPageSpinner />
  if (error)
    return (
      <div className="container-x py-10"><div className="card"><ErrorState message={error} onRetry={load} /></div></div>
    )

  return (
    <div className="container-x py-8 sm:py-10">
      <Link to="/employers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange">
        <ArrowLeft className="h-4 w-4" />
        सभी नियोक्ता
      </Link>

      <div className="mt-4 card p-6">
        <div className="flex items-center gap-4">
          {employer?.avatar ? (
            <img
              src={employer.avatar}
              alt={employer.name}
              className="h-16 w-16 rounded-full object-cover ring-2 ring-orange-100 dark:ring-orange-950"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-roz-blue text-2xl font-extrabold text-white">
              {(employer?.name || '?').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{employer?.name || 'नियोक्ता'}</h1>
            {employer?.companyName ? (
              <p className="flex items-center gap-1.5 text-sm text-slate-500">
                <Building2 className="h-4 w-4 text-roz-blue" /> {employer.companyName}
              </p>
            ) : null}
            {employer?.city || employer?.village ? (
              <p className="flex items-center gap-1.5 text-sm text-slate-500">
                <MapPin className="h-4 w-4 text-roz-blue" /> {employer.city || employer.village}
              </p>
            ) : null}
          </div>
        </div>
        {employer?.bio ? <p className="mt-4 text-sm text-slate-600">{employer.bio}</p> : null}
      </div>

      <h2 className="mt-8 text-lg font-bold text-slate-900 dark:text-slate-100">
        उपलब्ध काम <span className="text-sm font-medium text-slate-400">({jobs.length})</span>
      </h2>

      {jobs.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Briefcase}
            title="कोई काम नहीं"
            text="इस नियोक्ता के पास अभी कोई उपलब्ध काम नहीं है।"
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => (
            <div key={j._id} className="card flex flex-col p-5">
              <p className="font-bold text-slate-900 dark:text-slate-100">{j.title}</p>
              {j.category?.name ? (
                <span className="badge mt-2 w-fit bg-orange-50 text-roz-orange dark:bg-orange-950">{j.category.name}</span>
              ) : null}
              <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                <p className="inline-flex items-center gap-1.5">
                  <IndianRupee className="h-4 w-4 text-roz-orange" /> {formatINR(j.price)}
                </p>
                {j.location ? (
                  <p className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-roz-blue" /> {j.location}
                  </p>
                ) : null}
                {j.startTime ? (
                  <p className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-400" /> {formatDateTime(j.startTime)}
                  </p>
                ) : null}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link to={`/jobs/${j._id}`} className="btn-secondary btn-sm flex-1">
                  विवरण
                </Link>
                {user?.role === 'worker' ? (
                  <button type="button" onClick={() => openApply(j)} className="btn-primary btn-sm flex-1">
                    <Send className="h-3.5 w-3.5" />
                    Apply
                  </button>
                ) : !user ? (
                  <Link to="/login" state={{ from: `/employers/${id}` }} className="btn-primary btn-sm flex-1">
                    Apply
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <ApplyJobModal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        job={selectedJob}
        onApplied={() => setSelectedJob(null)}
      />
    </div>
  )
}
