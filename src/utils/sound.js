// Tiny notification sound generated with the Web Audio API, so there is no
// external audio file to ship. Falls back silently on browsers that block
// audio until a user gesture.
let ctx = null
let unlockBound = false

function createContext() {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  if (!ctx) ctx = new AudioCtx()
  return ctx
}

// Browsers keep an AudioContext suspended until the page sees a user gesture.
// These listeners are bound eagerly (not on the first notification) so the very
// first ding is already audible, and they stay bound because the context can be
// re-suspended later. Both are cheap and passive.
function bindUnlock() {
  if (typeof window === 'undefined' || unlockBound) return
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return
  unlockBound = true
  const unlock = () => {
    const audio = createContext()
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {})
  }
  ;['pointerdown', 'keydown', 'touchstart'].forEach((evt) =>
    window.addEventListener(evt, unlock, { passive: true })
  )
}

// Call this as soon as a logged-in shell mounts so audio is ready before the
// first notification arrives.
export function primeNotificationAudio() {
  bindUnlock()
  const audio = createContext()
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {})
}

function getContext() {
  const audio = createContext()
  if (!audio) return null
  bindUnlock()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
  return audio
}

export function playNotificationSound() {
  const audio = getContext()
  if (!audio) return
  try {
    const now = audio.currentTime
    // Two short, pleasant blips (a rising "ding-dong") so it reads as a
    // notification rather than an error.
    const notes = [
      { freq: 880, at: 0, dur: 0.12 },
      { freq: 1174.7, at: 0.14, dur: 0.18 },
    ]
    notes.forEach(({ freq, at, dur }) => {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + at)
      gain.gain.exponentialRampToValueAtTime(0.18, now + at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + dur)
      osc.connect(gain)
      gain.connect(audio.destination)
      osc.start(now + at)
      osc.stop(now + at + dur + 0.02)
    })
  } catch {
    /* ignore audio errors */
  }
}
