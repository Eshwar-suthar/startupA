import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  MapPin,
  Clock,
  IndianRupee,
  Phone,
  Briefcase,
  FileText,
  CheckCircle2,
  Send,
  ArrowLeft,
} from 'lucide-react'
import { getJob } from '../services/jobs.js'
import { formatINR, formatDateTime } from '../utils/format.js'
import { statusBadge } from '../utils/status.js'
import { FullPageSpinner } from '../components/Spinner.jsx'
import ErrorState from '../components/ErrorState.jsx'
import Badge from '../components/Badge.jsx'
import ApplyJobModal from '../components/ApplyJobModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function JobDetails() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()

  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [applyOpen, setApplyOpen] = useState(false)
  const [alreadyApplied, setAlreadyApplied] = useState(false)

  function load() {
    setLoading(true)
    setError('')
    getJob(id)
      .then((resp) => {
        const j = resp?.job || resp?.data || resp
        setJob(j)
        if (typeof resp?.hasApplied === 'boolean') setAlreadyApplied(resp.hasApplied)
        else if (Array.isArray(resp?.myApplication)) setAlreadyApplied(resp.myApplication.length > 0)
        else if (j?.myApplication) setAlreadyApplied(true)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (searchParams.get('apply') === '1' && user?.role === 'worker') {
      setApplyOpen(true)
    }
  }, [searchParams, user])

  if (loading) return <FullPageSpinner />

  if (error)
    return (
      <div className="container-x py-10">
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      </div>
    )
  if (!job)
    return (
      <div className="container-x py-10">
        <div className="card">
          <ErrorState message="काम नहीं मिला।" onRetry={load} />
        </div>
      </div>
    )

  const st = statusBadge('job', job.status)
  // The API exposes a single `skill` string; older records may carry `skills`.
  const skillList = Array.isArray(job.skills)
    ? job.skills
    : String(job.skill || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
  const isOwner =
    user && (job.employer?._id === user._id || job.employer === user._id)
  const isWorker = user?.role === 'worker'

  return (
    <div className="container-x py-8 sm:py-10">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange dark:text-slate-400">
        <ArrowLeft className="h-4 w-4" />
        सभी काम
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border border-orange-100 bg-orange-50 text-roz-orange dark:border-orange-900 dark:bg-orange-950 dark:text-orange-300">
              {job.category?.name || job.category || 'सामान्य'}
            </Badge>
            {job.status ? <Badge className={st.cls}>{st.label}</Badge> : null}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-3xl">
            {job.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <IndianRupee className="h-4 w-4 text-roz-orange" />
              <strong className="text-lg text-slate-900 dark:text-slate-100">{formatINR(job.price)}</strong>
              {job.unit ? <span className="text-slate-400 dark:text-slate-500">/{job.unit}</span> : null}
            </span>
            {job.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-roz-blue" />
                {job.location}
              </span>
            ) : null}
            {job.startTime ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-roz-blue" />
                {formatDateTime(job.startTime)}
              </span>
            ) : null}
          </div>

          {skillList.length ? (
            <div className="mt-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                आवश्यक कौशल
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {skillList.map((s, i) => (
                  <Badge key={`${s}-${i}`} className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">{s}</Badge>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              काम का विवरण
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {job.description || 'कोई विवरण उपलब्ध नहीं है।'}
            </p>
          </div>

          {job.requirements?.length ? (
            <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                आवश्यकताएं
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {job.requirements.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {job.createdAt ? (
            <p className="mt-6 text-xs text-slate-400 dark:text-slate-500">
              पोस्ट किया गया: {formatDateTime(job.createdAt)}
            </p>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              नियोक्ता
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-roz-orange to-roz-blue text-lg font-extrabold text-white">
                {(job.employer?.name || '?').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-slate-100">
                  {job.employer?.name || 'अनजान'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <Briefcase className="mr-1 inline h-3 w-3" />
                  नियोक्ता
                </p>
              </div>
            </div>
            {job.employer?.mobile ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <Phone className="h-4 w-4 text-roz-blue" />
                {job.employer.mobile}
              </p>
            ) : null}
            {job.employer?.city ? (
              <p className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <MapPin className="h-4 w-4 text-roz-blue" />
                {job.employer.city}
              </p>
            ) : null}
          </div>

          {isOwner ? (
            <Link to="/my-jobs" className="btn-primary w-full">
              <FileText className="h-4 w-4" />
              आवेदन देखें
            </Link>
          ) : isWorker && !alreadyApplied ? (
            <button
              type="button"
              onClick={() => setApplyOpen(true)}
              className="btn-primary w-full"
            >
              <Send className="h-4 w-4" />
              आवेदन करें
            </button>
          ) : alreadyApplied && isWorker ? (
            <div className="card border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-900 dark:bg-emerald-950">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <p className="mt-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                आपने आवेदन कर दिया है
              </p>
              <Link to="/my-applications" className="mt-3 inline-block text-sm font-semibold text-roz-blue hover:underline">
                मेरे आवेदन देखें
              </Link>
            </div>
          ) : !user ? (
            <Link to="/login" state={{ from: `/jobs/${id}?apply=1` }} className="btn-primary w-full">
              लॉगिन कर आवेदन करें
            </Link>
          ) : null}
        </div>
      </div>

      <ApplyJobModal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        job={job}
        onApplied={() => {
          setAlreadyApplied(true)
          setApplyOpen(false)
        }}
      />
    </div>
  )
}
