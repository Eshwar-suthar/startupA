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
import { Shimmer } from '../components/Skeleton.jsx'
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
      <Link to="/workers" className="title-link inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 dark:text-slate-400">
        <ArrowLeft className="h-4 w-4" />
        सभी मज़दूर
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div>
          <div className="card p-6 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-roz-blue text-4xl font-extrabold text-white ring-4 ring-orange-50 dark:ring-slate-800">
              {worker.name?.charAt(0).toUpperCase() || '?'}
            </div>
            <h1 className="section-title mt-4">{worker.name}</h1>
            <div className="mt-2 flex items-center justify-center">
              <RatingStars value={worker.avgRating || worker.rating} />
              <span className="muted ml-1 text-xs">
                ({reviewCount})
              </span>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Badge className={isAvailable ? 'badge-success' : 'badge-neutral'}>
                {isAvailable ? 'उपलब्ध' : 'व्यस्त'}
              </Badge>
              {isVerified ? (
                <Badge className="badge-info">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  सत्यापित
                </Badge>
              ) : null}
            </div>

            <div className="mt-5 space-y-2 text-left text-sm text-slate-600">
              {desiredWork ? (
                <p className="surface flex items-start gap-2 rounded-xl bg-orange-50 px-3 py-2.5 dark:bg-orange-950/40">
                  <HardHat className="mt-0.5 h-4 w-4 shrink-0 text-roz-orange" />
                  <span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">काम करना चाहता है: </span>
                    {desiredWork}
                  </span>
                </p>
              ) : null}
              {worker.city ? (
                <p className="surface flex items-center gap-2 rounded-xl px-3 py-2.5">
                  <MapPin className="h-4 w-4 text-roz-blue" />
                  {worker.city}
                </p>
              ) : null}
              {worker.experience ? (
                <p className="surface flex items-center gap-2 rounded-xl px-3 py-2.5">
                  <Briefcase className="h-4 w-4 text-roz-blue" />
                  {worker.experience} वर्ष का अनुभव
                </p>
              ) : null}
              {worker.mobile && user ? (
                <p className="surface flex items-center gap-2 rounded-xl px-3 py-2.5">
                  <Phone className="h-4 w-4 text-roz-blue" />
                  {worker.mobile}
                </p>
              ) : user && user.role === 'employer' && user._id !== worker._id ? (
                <p className="surface flex items-start gap-2 rounded-xl bg-orange-50 px-3 py-2.5 text-xs text-roz-orange dark:bg-orange-950/40 dark:text-orange-300">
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
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              कौशल
            </h2>
            {skills.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((s, i) => (
                  <Badge key={i} className="badge-accent">{s}</Badge>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">कौशल सूची उपलब्ध नहीं है।</p>
            )}
          </div>

          <div className="card p-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              मेरे बारे में
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {worker.bio || worker.about || 'प्रोफ़ाइल विवरण जल्द ही उपलब्ध होगा।'}
            </p>
          </div>

          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <Star className="h-4 w-4 text-amber-500" />
              समीक्षाएं ({reviews.length})
            </h2>
            {reviewsLoading ? (
              <div className="mt-4 space-y-4" role="status" aria-label="समीक्षाएं लोड हो रही हैं">
                {[0, 1].map((i) => (
                  <div key={i} className="space-y-2">
                    <Shimmer className="h-3 w-1/3" />
                    <Shimmer className="h-3 w-2/3" />
                  </div>
                ))}
              </div>
            ) : reviews.length ? (
              <ul className="mt-4 space-y-4">
                {reviews.map((r) => (
                  <li key={r._id} className="border-b border-slate-200/70 pb-4 last:border-0 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {r.reviewer?.name || r.from?.name || 'ग्राहक'}
                      </p>
                      <span className="text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
                    </div>
                    <RatingStars value={r.rating} size="h-3.5 w-3.5" />
                    {r.comment ? (
                      <p className="muted mt-1.5">{r.comment}</p>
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
