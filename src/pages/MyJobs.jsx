import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Files,
  Check,
  X,
  CalendarPlus,
} from 'lucide-react'
import { myJobs, deleteJob, applicationsForJob, updateApplication } from '../services/jobs.js'
import { myBookings } from '../services/bookings.js'
import { formatINR, formatDateTime } from '../utils/format.js'
import { statusBadge, BOOKING_STATUS } from '../utils/status.js'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Modal from '../components/Modal.jsx'
import BookWorkerModal from '../components/BookWorkerModal.jsx'
import { useToast } from '../context/ToastContext.jsx'

export default function MyJobs() {
  const { showToast } = useToast()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [appsOpen, setAppsOpen] = useState(null)
  const [apps, setApps] = useState([])
  const [appsLoading, setAppsLoading] = useState(false)
  // applicationId -> booking, so each applicant shows its real booking state.
  const [appsBookings, setAppsBookings] = useState({})

  const [bookTarget, setBookTarget] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [busy, setBusy] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    myJobs()
      .then((resp) => setJobs(resp?.jobs || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function openApps(job) {
    setAppsOpen(job)
    setAppsLoading(true)
    setApps([])
    setAppsBookings({})
    applicationsForJob(job._id)
      .then((resp) => setApps(resp?.applications || resp?.data || resp || []))
      .catch(() => setApps([]))
      .finally(() => setAppsLoading(false))
    // Bookings already created for these applications come from the real API.
    myBookings()
      .then((resp) => {
        const list = resp?.bookings || resp?.data || resp || []
        const map = {}
        list.forEach((b) => {
          if (b.application) map[String(b.application)] = b
        })
        setAppsBookings(map)
      })
      .catch(() => setAppsBookings({}))
  }

  function handleDecision(app, status) {
    setBusy(app._id)
    updateApplication(app._id, { status })
      .then(() => {
        showToast(`आवेदन ${status === 'accepted' ? 'स्वीकृत' : 'अस्वीकृत'} किया गया।`, 'success')
        openApps(appsOpen)
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  function handleDelete() {
    if (!confirmDelete) return
    setBusy(confirmDelete._id)
    deleteJob(confirmDelete._id)
      .then(() => {
        showToast('काम हटा दिया गया।', 'success')
        setConfirmDelete(null)
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">मेरे काम</h1>
        <Link to="/jobs/new" className="btn-primary">
          <Plus className="h-4 w-4" /> नया काम पोस्ट करें
        </Link>
      </div>

      {loading ? (
        <RowSkeleton count={5} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : jobs.length ? (
        <div className="card divide-y divide-slate-100">
          {jobs.map((j) => {
            const st = statusBadge('job', j.status)
            return (
              <div key={j._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/jobs/${j._id}`} className="font-bold text-slate-800 dark:text-slate-100 hover:text-roz-orange">
                      {j.title}
                    </Link>
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                    <span>{formatINR(j.price)}{j.unit ? `/${j.unit}` : ''}</span>
                    {j.location ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {j.location}
                      </span>
                    ) : null}
                    <span>{formatDateTime(j.startTime)}</span>
                    <span>{j.applicationsCount || j.applicationCount || 0} आवेदन</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openApps(j)}
                    className="btn-outline btn-sm"
                  >
                    <Files className="h-3.5 w-3.5" /> आवेदन देखें
                  </button>
                  <Link to={`/jobs/edit/${j._id}`} className="btn-outline btn-sm">
                    <Pencil className="h-3.5 w-3.5" /> संपादित करें
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(j)}
                    className="btn-danger btn-sm"
                    disabled={busy === j._id}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> हटाएं
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={Plus}
            title="अभी कोई काम नहीं"
            text="अपना पहला काम पोस्ट करें और मज़दूरों से सीधे जुड़ें।"
            actionLabel="काम पोस्ट करें"
            actionTo="/jobs/new"
          />
        </div>
      )}

      <Modal
        open={Boolean(appsOpen)}
        onClose={() => setAppsOpen(null)}
        title={`आवेदन — ${appsOpen?.title || ''}`}
        size="lg"
      >
        {appsLoading ? (
          <RowSkeleton count={3} />
        ) : apps.length ? (
          <ul className="space-y-3">
            {apps.map((a) => {
              const st = statusBadge('application', a.status)
              const booking = appsBookings[String(a._id)]
              const bSt = booking ? BOOKING_STATUS[booking.status] : null
              return (
                <li key={a._id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{a.worker?.name || 'मज़दूर'}</p>
                      <p className="text-xs text-slate-500">
                        {a.worker?.city ? `${a.worker.city} · ` : ''}
                        {/* The applications API never exposes contact details, so the
                            number only comes from the booking once one exists. */}
                        {booking?.worker?.mobile ? (
                          <a href={`tel:+91${booking.worker.mobile}`} className="font-semibold text-roz-blue hover:underline">
                            +91 {booking.worker.mobile}
                          </a>
                        ) : null}
                      </p>
                    </div>
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                  </div>
                  {a.note || a.coverLetter ? (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-sm text-slate-600">
                      {a.note || a.coverLetter}
                    </p>
                  ) : null}
                  {a.worker?.skills?.length ? (
                    <p className="mt-2 flex flex-wrap gap-1.5">
                      {a.worker.skills.map((s, i) => (
                        <span key={i} className="badge bg-orange-50 text-roz-orange">{s}</span>
                      ))}
                    </p>
                  ) : null}

                  {booking ? (
                    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span className="font-bold text-slate-700 dark:text-slate-200">बुकिंग:</span>
                      <span className={`badge ${bSt?.cls || 'bg-slate-100 text-slate-600'}`}>
                        {bSt?.label || booking.status}
                      </span>
                      <span>₹{booking.price}</span>
                      {booking.date ? <span>· {booking.date}</span> : null}
                      {booking.startTime ? <span>· {booking.startTime}</span> : null}
                      <Link to="/my-bookings" className="ml-auto font-semibold text-roz-blue hover:underline">
                        बुकिंग देखें
                      </Link>
                    </div>
                  ) : a.status === 'accepted' ? (
                    <button
                      type="button"
                      className="btn-primary btn-sm mt-3"
                      onClick={() => setBookTarget({ application: a, job: appsOpen })}
                    >
                      <CalendarPlus className="h-3.5 w-3.5" /> मज़दूर बुक करें
                    </button>
                  ) : null}

                  {a.status === 'pending' ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        disabled={busy === a._id}
                        onClick={() => handleDecision(a, 'accepted')}
                      >
                        <Check className="h-3.5 w-3.5" /> स्वीकृत करें
                      </button>
                      <button
                        type="button"
                        className="btn-danger btn-sm"
                        disabled={busy === a._id}
                        onClick={() => handleDecision(a, 'rejected')}
                      >
                        <X className="h-3.5 w-3.5" /> अस्वीकृत करें
                      </button>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState icon={Files} title="कोई आवेदन नहीं" text="इस काम पर अभी कोई आवेदन नहीं आया।" />
        )}
      </Modal>

      <BookWorkerModal
        worker={bookTarget?.application?.worker}
        application={bookTarget?.application}
        job={bookTarget?.job}
        open={Boolean(bookTarget)}
        onClose={() => {
          setBookTarget(null)
          if (appsOpen) openApps(appsOpen)
        }}
      />

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="काम हटाएं"
        size="sm"
        footer={
          <>
            <button type="button" onClick={() => setConfirmDelete(null)} className="btn-outline">
              रद्द करें
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy === confirmDelete?._id}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4" /> हटाएं
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          क्या आप वाकई <strong>{confirmDelete?.title}</strong> को हटाना चाहते हैं? यह क्रिया
          वापस नहीं हो सकती।
        </p>
      </Modal>
    </div>
  )
}
