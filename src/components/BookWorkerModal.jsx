import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarPlus, User } from 'lucide-react'
import { myJobs } from '../services/jobs.js'
import { createBooking } from '../services/bookings.js'
import { splitJobSchedule } from '../utils/format.js'
import Modal from './Modal.jsx'
import { useToast } from '../context/ToastContext.jsx'

// Builds the form state for a job, prefilling everything the job already knows.
const formForJob = (job) => {
  const schedule = splitJobSchedule(job?.startTime)
  return {
    jobId: job?._id || '',
    date: schedule.date,
    startTime: schedule.startTime,
    price: job?.price ?? '',
    location: job?.location || '',
    note: '',
  }
}

export default function BookWorkerModal({ worker, application, job, open, onClose, onBooked }) {
  const { showToast } = useToast()
  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [form, setForm] = useState({ jobId: '', date: '', startTime: '', price: '', location: '', note: '' })
  const [submitting, setSubmitting] = useState(false)

  // When opened from an application we already know the job, so lock it in and
  // do not bother listing every other job the employer owns.
  const applicationId = application?._id

  useEffect(() => {
    if (!open) return undefined
    setSubmitting(false)

    if (applicationId) {
      setJobs(job ? [job] : [])
      setJobsLoading(false)
      setForm({
        ...formForJob(job),
        jobId: job?._id || application?.job?._id || application?.job || '',
        note: application?.note || application?.coverLetter || '',
      })
      return undefined
    }

    setJobsLoading(true)
    myJobs()
      .then((resp) => {
        const list = resp?.jobs || resp?.data || resp || []
        setJobs(list)
        const selected = job ? list.find((j) => j._id === (job._id || job)) || job : list[0]
        setForm(formForJob(selected))
      })
      .catch(() => setJobs([]))
      .finally(() => setJobsLoading(false))
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, applicationId, job?._id])

  if (!worker) return null

  function onJobChange(jobId) {
    const picked = jobs.find((j) => j._id === jobId)
    // Keep whatever the employer already typed for date/time; only fill the blanks.
    setForm((prev) => ({
      ...formForJob(picked),
      date: prev.date || splitJobSchedule(picked?.startTime).date,
      startTime: prev.startTime || splitJobSchedule(picked?.startTime).startTime,
      note: prev.note,
    }))
  }

  function submit(e) {
    e.preventDefault()
    const payload = applicationId
      ? { applicationId, date: form.date, startTime: form.startTime, price: Number(form.price) || undefined, location: form.location?.trim() || undefined, note: form.note?.trim() || undefined }
      : {
          workerId: worker._id,
          jobId: form.jobId || undefined,
          date: form.date,
          startTime: form.startTime,
          price: Number(form.price),
          location: form.location?.trim() || undefined,
          note: form.note?.trim() || undefined,
        }
    if (!payload.price || payload.price < 1) {
      showToast('वैध कीमत (₹) भरें।', 'error')
      return
    }
    setSubmitting(true)
    createBooking(payload)
      .then((resp) => {
        showToast('बुकिंग अनुरोध मज़दूर को भेज दिया गया।', 'success')
        onClose()
        // Let the caller refresh: the worker's number is only revealed once a
        // booking exists, so the profile has to be re-fetched to show it.
        onBooked?.(resp?.booking || resp)
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSubmitting(false))
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${worker.name} को बुक करें`}
      footer={
        <>
          <button type="button" className="btn-outline" onClick={onClose}>रद्द करें</button>
          <button type="submit" form="book-form" disabled={submitting} className="btn-primary">
            <CalendarPlus className="h-4 w-4" />
            {submitting ? 'भेजा जा रहा है…' : 'Send Booking Request'}
          </button>
        </>
      }
    >
      <form id="book-form" onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">मज़दूर का नाम</label>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800 dark:bg-slate-800">
            <User className="h-4 w-4 shrink-0 text-roz-orange" />
            <span className="truncate">{worker.name}</span>
            {worker.city ? (
              <span className="ml-auto shrink-0 text-xs font-normal text-slate-400">{worker.city}</span>
            ) : null}
          </div>
        </div>

        {jobsLoading ? (
          <p className="text-sm text-slate-400">आपके काम लोड हो रहे हैं…</p>
        ) : applicationId ? (
          <div>
            <label className="label">काम</label>
            <div className="rounded-xl bg-orange-50 px-3 py-2.5 text-sm font-semibold text-roz-orange dark:bg-orange-950 dark:text-orange-300">
              {job?.title || 'चयनित आवेदन'}
            </div>
          </div>
        ) : jobs.length ? (
          <div>
            <label className="label">काम</label>
            <select className="input" value={form.jobId} onChange={(e) => onJobChange(e.target.value)}>
              <option value="">बिना काम के बुक करें</option>
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.title} — ₹{j.price} {j.location ? `(${j.location})` : ''}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            आपने अभी कोई काम पोस्ट नहीं किया है। <Link to="/jobs/new" className="font-bold underline">यहाँ पोस्ट करें</Link> या बिना काम के बुक करें।
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">तारीख</label>
            <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div>
            <label className="label">समय</label>
            <input className="input" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">कीमत (₹)</label>
            <input className="input" type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="जैसे 500" />
          </div>
          <div>
            <label className="label">लोकेशन</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="जैसे Bhaleri" />
          </div>
        </div>

        <div>
          <label className="label">नोट (वैकल्पिक)</label>
          <textarea className="input min-h-20" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="मज़दूर के लिए संदेश…" />
        </div>
      </form>
    </Modal>
  )
}
