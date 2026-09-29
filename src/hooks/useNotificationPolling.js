import { useEffect, useRef, useState } from 'react'
import { getNotifications } from '../services/notifications.js'
import { playNotificationSound, primeNotificationAudio } from '../utils/sound.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'

// Polls the notifications endpoint and returns the unread count. When a new
// booking notification arrives while the user is on the site, it shows a toast
// and plays a short sound so a worker hears about a new booking request
// without having to refresh the page.
export function useNotificationPolling({ enabled = true, intervalMs = 20000 } = {}) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [unreadCount, setUnreadCount] = useState(0)
  const seenRef = useRef(null)

  useEffect(() => {
    if (!enabled || !user) return undefined
    let cancelled = false

    // Unlock audio now so the first booking notification is already audible.
    primeNotificationAudio()

    const tick = async () => {
      try {
        const resp = await getNotifications()
        if (cancelled) return

        const notifications = resp?.notifications || []
        const ids = notifications.map((n) => n._id)
        setUnreadCount(Number(resp?.unreadCount) || 0)

        // The first poll only establishes a baseline, so opening the app does
        // not fire a burst of sounds for old notifications.
        if (seenRef.current === null) {
          seenRef.current = new Set(ids)
          return
        }

        const fresh = notifications.filter((n) => !seenRef.current.has(n._id))
        seenRef.current = new Set(ids)
        if (fresh.length === 0) return

        const booking = fresh.find((n) => n.type === 'booking' && n.booking)
        if (!booking) return

        playNotificationSound()
        const text = [booking.title, booking.message].filter(Boolean).join(' — ')
        showToast(text, 'info', 6000)
      } catch {
        /* keep the last known count on transient network errors */
      }
    }

    tick()
    const id = setInterval(tick, intervalMs)
    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [enabled, user, intervalMs, showToast])

  return unreadCount
}
