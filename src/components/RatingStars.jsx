import { Star, StarHalf } from 'lucide-react'

export default function RatingStars({ value = 0, size = 'h-4 w-4' }) {
  const rating = Number(value) || 0
  const full = Math.floor(rating)
  const hasHalf = rating - full >= 0.5

  return (
    <span className="inline-flex shrink-0 items-center gap-0.5" aria-label={`रेटिंग ${rating} / 5`}>
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full) {
          return <Star key={i} className={`${size} fill-amber-400 text-amber-400`} />
        }
        if (i === full && hasHalf) {
          return (
            <span key={i} className="relative inline-flex">
              <Star className={`${size} text-slate-300 dark:text-slate-600`} />
              <StarHalf className={`${size} absolute inset-0 fill-amber-400 text-amber-400`} />
            </span>
          )
        }
        return <Star key={i} className={`${size} text-slate-300 dark:text-slate-600`} />
      })}
      <span className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
        {rating ? rating.toFixed(1) : ''}
      </span>
    </span>
  )
}