import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, Star, Briefcase, Eye, CalendarPlus, HardHat } from 'lucide-react'
import RatingStars from './RatingStars.jsx'
import BookWorkerModal from './BookWorkerModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

function initial(name) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

export default function WorkerCard({ worker }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [bookOpen, setBookOpen] = useState(false)

  if (!worker) return null
  const isAvailable = worker.isAvailable !== false

  const skills = worker.skills || []
  const desiredWork = worker.desiredWork || (skills.length ? skills.join(', ') : '')

  function handleBook() {
    if (!user) {
      navigate('/login', { state: { from: `/workers/${worker._id}` } })
      return
    }
    if (user.role !== 'employer') {
      showToast('बुकिंग केवल नियोक्ता कर सकते हैं।', 'warning')
      return
    }
    setBookOpen(true)
  }

  return (
    <article className="card flex flex-col items-center p-6 text-center transition-shadow hover:shadow-md">
      <div className="relative">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-roz-orange to-roz-blue text-2xl font-extrabold text-white">
          {initial(worker.name)}
        </div>
        <span
          className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white dark:border-slate-900 ${
            isAvailable ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
          }`}
          title={isAvailable ? 'उपलब्ध' : 'उपलब्ध नहीं'}
        />
      </div>

      <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
        <Link to={`/workers/${worker._id}`} className="hover:text-roz-orange">
          {worker.name}
        </Link>
      </h3>

      <div className="mt-1">
        <RatingStars value={worker.avgRating || worker.rating} />
      </div>

      <div className="mt-3 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        {desiredWork ? (
          <p className="inline-flex items-start gap-1">
            <HardHat className="mt-0.5 h-3.5 w-3.5 shrink-0 text-roz-orange" />
            <span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">काम करना चाहता है:</span>{' '}
              {desiredWork}
            </span>
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          {worker.city ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {worker.city}
            </span>
          ) : null}
          {worker.experience ? (
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" />
              {worker.experience} वर्ष अनुभव
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5" />
              {worker.reviewsCount || worker.reviewCount || 0} समीक्षाएं
            </span>
          )}
        </div>
      </div>

      <span
        className={`badge mt-3 ${
          isAvailable
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300'
        }`}
      >
        {isAvailable ? 'उपलब्ध' : 'व्यस्त'}
      </span>

      <div className="mt-4 flex w-full items-stretch gap-2">
        <button type="button" onClick={handleBook} className="btn-primary btn-sm flex-1">
          <CalendarPlus className="h-3.5 w-3.5" />
          बुक करें
        </button>
        <Link to={`/workers/${worker._id}`} className="btn-outline btn-sm flex-1">
          <Eye className="h-3.5 w-3.5" />
          प्रोफ़ाइल देखें
        </Link>
      </div>

      <BookWorkerModal worker={worker} open={bookOpen} onClose={() => setBookOpen(false)} />
    </article>
  )
}
