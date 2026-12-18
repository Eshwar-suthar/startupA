import { useEffect, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'

const SPLASH_KEY = 'rozwork.opening.seen'
const FADE_MS = 300

function alreadySeen() {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SPLASH_KEY, '1')
  } catch {
    return
  }
}

export default function OpeningSplash() {
  const [open, setOpen] = useState(() => !alreadySeen())
  const [leaving, setLeaving] = useState(false)
  const [photoFailed, setPhotoFailed] = useState(false)

  useEffect(() => {
    if (open) markSeen()
  }, [open])

  useEffect(() => {
    if (!leaving) return undefined
    const timer = setTimeout(() => setOpen(false), FADE_MS)
    return () => clearTimeout(timer)
  }, [leaving])

  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(e) {
      if (e.key === 'Escape') setLeaving(true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!open) return null

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 px-5 backdrop-blur-sm transition-opacity duration-300 ${
        leaving ? 'opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="RozWork में स्वागत है"
    >
      <div
        className={`card relative w-full max-w-sm p-7 text-center shadow-lift transition-[transform,opacity] duration-300 ${
          leaving ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => setLeaving(true)}
          aria-label="स्वागत संदेश बंद करें"
          className="icon-btn absolute right-3 top-3 h-8 w-8"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-orange-100 dark:bg-orange-950/40">
          {photoFailed ? (
            <span className="text-3xl font-extrabold text-roz-orange">RW</span>
          ) : (
            <img
              src="/images/founder.png"
              alt="RozWork के संस्थापक"
              onError={() => setPhotoFailed(true)}
              className="h-full w-full object-cover object-top"
            />
          )}
        </div>
        <p className="mt-3 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-roz-orange dark:bg-orange-950/50 dark:text-orange-300">
          संस्थापक • RozWork
        </p>
        <p className="eyebrow mt-4">RozWork में स्वागत है</p>
        <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
          नमस्ते! मैं RozWork का संस्थापक हूँ।
        </h2>
        <p className="muted mt-2">सही काम, सही मज़दूर — आपकी शुरुआत यहीं से होती है।</p>
        <button type="button" onClick={() => setLeaving(true)} className="btn-ghost btn-sm mx-auto mt-5">
          Skip / आगे बढ़ें
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
