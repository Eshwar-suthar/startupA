import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  UserCircle,
  Phone,
  Mail,
  MapPin,
  Save,
  HardHat,
  Briefcase,
  CalendarCheck,
  ArrowRight,
} from 'lucide-react'
import { updateOwnProfile } from '../services/users.js'
import { myBookings } from '../services/bookings.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { useWalletBalance } from '../hooks/useWalletBalance.js'
import { useLanguage } from '../context/LanguageContext.jsx'
import { fieldError } from '../utils/validators.js'
import { timeAgo } from '../utils/format.js'
import { statusBadge } from '../utils/status.js'
import { FullPageSpinner } from '../components/Spinner.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function Profile() {
  const { user, setUser } = useAuth()
  const { showToast } = useToast()
  const isWorker = user?.role === 'worker'
  const isEmployer = user?.role === 'employer'
  const { balance: coinBalance } = useWalletBalance(Boolean(user) && user?.role !== 'admin', user?._id)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState({})
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [bookings, setBookings] = useState([])
  const [bookingsLoading, setBookingsLoading] = useState(isEmployer)

  function load() {
    setLoading(true)
    setError('')
    const u = user
    const base = {
      name: u?.name || '',
      mobile: u?.mobile || '',
      email: u?.email || '',
      city: u?.city || '',
      bio: u?.bio || u?.about || '',
    }
    if (u?.role === 'worker') {
      base.skills = Array.isArray(u.skills)
        ? u.skills.join(', ')
        : u.skills || ''
      base.experience = u.experience || ''
      base.available = u.availability !== 'not_available' && u.availability !== 'busy'
    }
    setForm(base)
    setLoading(false)
  }

  function loadBookings() {
    if (!isEmployer) return
    setBookingsLoading(true)
    myBookings({ limit: 5 })
      .then((resp) => setBookings(resp?.bookings || resp?.data || resp || []))
      .catch(() => setBookings([]))
      .finally(() => setBookingsLoading(false))
  }

  useEffect(() => {
    load()
    loadBookings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    errs.name = fieldError('name', form.name)
    errs.mobile = fieldError('mobile', form.mobile)
    if (isWorker && form.skills && !form.skills.trim()) {
      errs.skills = 'कम से कम एक कौशल दर्ज करें।'
    }
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    const payload = {
      name: form.name.trim(),
      city: form.city,
      bio: form.bio,
    }
    if (isWorker) {
      payload.skills = form.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      payload.experience = form.experience
      payload.availability = form.available ? 'available' : 'not_available'
    }

    setSaving(true)
    updateOwnProfile(payload)
      .then((resp) => {
        const u = resp?.user || resp?.data || resp
        setUser(u)
        showToast('प्रोफ़ाइल अपडेट हो गई! ✅', 'success')
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  if (loading) return <FullPageSpinner />
  if (error)
    return (
      <div className="card">
        <ErrorState message={error} onRetry={load} />
      </div>
    )

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-roz-blue text-2xl font-extrabold text-white">
            {(form.name || user?.name || '?').charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{form.name}</h1>
            <p className="text-sm text-slate-500">
              {isWorker ? 'मज़दूर प्रोफ़ाइल' : 'नियोक्ता प्रोफ़ाइल'}
            </p>
          </div>
        </div>
      </div>

      {isEmployer ? (
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
              <CalendarCheck className="h-5 w-5 text-roz-orange" /> मेरी बुकिंग्स
            </h2>
            <Link to="/my-bookings" className="btn-ghost btn-sm">
              सभी देखें <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4">
            {bookingsLoading ? (
              <p className="text-sm text-slate-400">बुकिंग्स लोड हो रही हैं…</p>
            ) : bookings.length ? (
              <ul className="space-y-2">
                {bookings.map((b) => {
                  const st = statusBadge('booking', b.status)
                  return (
                    <li key={b._id} className="list-row flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-roz-blue text-sm font-extrabold text-white">
                          {(b.worker?.name || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{b.worker?.name || 'मज़दूर'}</p>
                          <p className="truncate text-xs text-slate-400">
                            {b.job?.title || ''} {b.job?.title && b.status ? '·' : ''} {timeAgo(b.createdAt)}
                          </p>
                        </div>
                      </div>
                      <span className={`badge shrink-0 ${st.cls}`}>{st.label}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="कोई बुकिंग नहीं"
                text="अब तक आपने कोई मज़दूर बुक नहीं किया है।"
              />
            )}
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
          <UserCircle className="h-5 w-5 text-roz-orange" /> मूल जानकारी
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="p-name">पूरा नाम</label>
            <input
              id="p-name"
              className="input"
              value={form.name || ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            {errors.name ? <p className="field-error">{errors.name}</p> : null}
          </div>
          <div>
            <label className="label" htmlFor="p-mobile">
              <Phone className="mr-1 inline h-3.5 w-3.5" /> मोबाइल
            </label>
            <input
              id="p-mobile"
              type="tel"
              className="input"
              value={form.mobile || ''}
              disabled
              title="मोबाइल नंबर अपडेट नहीं किया जा सकता।"
            />
            {errors.mobile ? <p className="field-error">{errors.mobile}</p> : null}
          </div>
          <div>
            <label className="label" htmlFor="p-email">
              <Mail className="mr-1 inline h-3.5 w-3.5" /> ईमेल
            </label>
            <input id="p-email" className="input" value={form.email || ''} disabled />
          </div>
          <div>
            <label className="label" htmlFor="p-city">
              <MapPin className="mr-1 inline h-3.5 w-3.5" /> शहर
            </label>
            <input
              id="p-city"
              className="input"
              placeholder="जैसे दिल्ली"
              value={form.city || ''}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
        </div>

        {isWorker ? (
          <>
            <h2 className="flex items-center gap-2 pt-2 text-lg font-bold text-slate-900 dark:text-slate-100">
              <HardHat className="h-5 w-5 text-roz-orange" /> काम की जानकारी
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="p-skills">कौशल (कॉमा से अलग करें)</label>
                <input
                  id="p-skills"
                  className="input"
                  placeholder="जैसे इलेक्ट्रीशियन, प्लंबिंग, पेंटिंग"
                  value={form.skills || ''}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                />
                {errors.skills ? <p className="field-error">{errors.skills}</p> : null}
              </div>
              <div>
                <label className="label" htmlFor="p-exp">
                  <Briefcase className="mr-1 inline h-3.5 w-3.5" /> अनुभव (वर्ष)
                </label>
                <input
                  id="p-exp"
                  type="number"
                  min="0"
                  className="input"
                  placeholder="जैसे 3"
                  value={form.experience || ''}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={Boolean(form.available)}
                    onChange={(e) => setForm({ ...form, available: e.target.checked })}
                    className="h-5 w-5 accent-roz-orange"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">मैं उपलब्ध हूं</span>
                    <span className="block text-xs text-slate-500">नए काम के लिए मुझसे संपर्क किया जा सकता है।</span>
                  </span>
                </label>
              </div>
            </div>
          </>
        ) : null}

        <div>
          <label className="label" htmlFor="p-bio">मेरे बारे में</label>
          <textarea
            id="p-bio"
            rows={4}
            className="input resize-none"
            placeholder="अपने अनुभव और विशेषताओं के बारे में बताएं…"
            value={form.bio || ''}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div className="flex justify-end border-t border-slate-200/80 pt-4 dark:border-slate-800">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'सेव हो रहा है…' : 'प्रोफ़ाइल सेव करें'}
          </button>
        </div>
      </form>
    </div>
  )
}
