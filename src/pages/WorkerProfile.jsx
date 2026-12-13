import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  MapPin,
  Briefcase,
  Phone,
  MessageSquare,
  ArrowLeft,
  Star,
  BadgeCheck,
  CalendarPlus,
  HardHat,
} from 'lucide-react'
import { getWorkerProfile, getWorkerReviews } from '../services/workers.js'
import { timeAgo } from '../utils/format.js'
import { FullPageSpinner } from '../components/Spinner.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Badge from '../components/Badge.jsx'
import RatingStars from '../components/RatingStars.jsx'
import BookWorkerModal from '../components/BookWorkerModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function WorkerProfile() {
  const { id } = useParams()
  const { user } = useAuth()
  const [worker, setWorker] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reviews, setReviews] = useState([])
  const [reviewsLoading, setReviewsLoading] = useState(true)

  const [bookOpen, setBookOpen] = useState(false)

  function load() {
    setLoading(true)
    setError('')
    getWorkerProfile(id)
      .then((resp) => {
        const w = resp?.worker || resp?.user || resp?.data || resp
        setWorker(w)
        return w
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  function loadReviews() {
    setReviewsLoading(true)
    getWorkerReviews(id)
      .then((resp) => setReviews(resp?.reviews || resp?.data || resp || []))
      .catch(() => setReviews([]))
      .finally(() => setReviewsLoading(false))
  }

  // Silent re-fetch after a booking: the worker's number only appears once a
  // booking exists, so refresh in place instead of flashing the page spinner.
  function refresh() {
    getWorkerProfile(id)
      .then((resp) => setWorker(resp?.worker || resp?.user || resp?.data || resp))
      .catch(() => {})
  }

  useEffect(() => {
    load()
    loadReviews()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (loading) return <FullPageSpinner />
  if (error)
    return (
      <div className="container-x py-10">
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      </div>
    )
  if (!worker)
    return (
      <div className="container-x py-10">
        <div className="card">
          <ErrorState message="मज़दूर नहीं मिला।" onRetry={load} />
        </div>
      </div>
    )

  const isWorkerUser = user?._id === worker._id
  const isAvailable =
    worker.isAvailable !== false &&
    worker.availability !== 'not_available' &&
    worker.availability !== 'busy'
  const isVerified = worker.isVerified || worker.verified
  const reviewCount = worker.reviewsCount || worker.reviewCount || reviews.length
  const skills = worker.skills || []
  const desiredWork = worker.desiredWork || (skills.length ? skills.join(', ') : '')

  return (
    <div className="container-x py-8 sm:py-10">
      <Link to="/workers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange">
        <ArrowLeft className="h-4 w-4" />
        सभी मज़दूर
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div>
          <div className="card p-6 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-roz-orange to-roz-blue text-4xl font-extrabold text-white">
              {worker.name?.charAt(0).toUpperCase() || '?'}
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-slate-100">{worker.name}</h1>
            <div className="mt-2 flex items-center justify-center">
              <RatingStars value={worker.avgRating || worker.rating} />
              <span className="ml-1 text-xs text-slate-400">
                ({reviewCount})
              </span>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Badge className={isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}>
                {isAvailable ? 'उपलब्ध' : 'व्यस्त'}
              </Badge>
              {isVerified ? (
                <Badge className="bg-blue-100 text-roz-blue">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  सत्यापित
                </Badge>
              ) : null}
            </div>

            <div className="mt-5 space-y-2 text-left text-sm text-slate-600">
              {desiredWork ? (
                <p className="flex items-start gap-2 rounded-xl bg-orange-50 px-3 py-2.5">
                  <HardHat className="mt-0.5 h-4 w-4 shrink-0 text-roz-orange" />
                  <span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">काम करना चाहता है: </span>
                    {desiredWork}
                  </span>
                </p>
              ) : null}
              {worker.city ? (
                <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                  <MapPin className="h-4 w-4 text-roz-blue" />
                  {worker.city}
                </p>
              ) : null}
              {worker.experience ? (
                <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                  <Briefcase className="h-4 w-4 text-roz-blue" />
                  {worker.experience} वर्ष का अनुभव
                </p>
              ) : null}
              {worker.mobile && user ? (
                <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                  <Phone className="h-4 w-4 text-roz-blue" />
                  {worker.mobile}
                </p>
              ) : user && user.role === 'employer' && user._id !== worker._id ? (
                <p className="flex items-start gap-2 rounded-xl bg-orange-50 px-3 py-2.5 text-xs text-roz-orange">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    नंबर बुकिंग के बाद दिखेगा। मज़दूर को बुक करने पर आपको यहाँ कॉल करने का विकल्प मिल जाएगा।
                  </span>
                </p>
              ) : null}
            </div>

            {user && user._id !== worker._id ? (
              <Link to={`/messages/${worker._id}`} className="btn-secondary mt-5 w-full">
                <MessageSquare className="h-4 w-4" />
                संदेश भेजें
              </Link>
            ) : null}
            {user?.role === 'employer' && user._id !== worker._id ? (
              <button type="button" onClick={() => setBookOpen(true)} className="btn-primary mt-3 w-full">
                <CalendarPlus className="h-4 w-4" />
                मज़दूर बुक करें
              </button>
            ) : null}
            {isWorkerUser ? (
              <Link to="/profile" className="btn-outline mt-3 w-full">
                प्रोफ़ाइल संपादित करें
              </Link>
            ) : null}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
              कौशल
            </h2>
            {skills.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((s, i) => (
                  <Badge key={i} className="bg-orange-50 text-roz-orange">{s}</Badge>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">कौशल सूची उपलब्ध नहीं है।</p>
            )}
          </div>

          <div className="card p-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
              मेरे बारे में
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {worker.bio || worker.about || 'प्रोफ़ाइल विवरण जल्द ही उपलब्ध होगा।'}
            </p>
          </div>

          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
              <Star className="h-4 w-4 text-amber-500" />
              समीक्षाएं ({reviews.length})
            </h2>
            {reviewsLoading ? (
              <p className="mt-3 text-sm text-slate-400">लोड हो रहा है…</p>
            ) : reviews.length ? (
              <ul className="mt-4 space-y-4">
                {reviews.map((r) => (
                  <li key={r._id} className="border-b border-slate-100 pb-4 last:border-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {r.reviewer?.name || r.from?.name || 'ग्राहक'}
                      </p>
                      <span className="text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
                    </div>
                    <RatingStars value={r.rating} size="h-3.5 w-3.5" />
                    {r.comment ? (
                      <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="अभी कोई समीक्षा नहीं"
                text="इस मज़दूर का कोई काम पूरा नहीं हुआ है या अभी कोई समीक्षा नहीं आई।"
              />
            )}
          </div>
        </div>
      </div>

      <BookWorkerModal worker={worker} open={bookOpen} onClose={() => setBookOpen(false)} onBooked={refresh} />
    </div>
  )
}
