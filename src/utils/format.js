export function formatINR(n) {
  const num = Number(n)
  if (Number.isNaN(num)) return '₹0'
  return '₹' + Math.round(num).toLocaleString('en-IN')
}

export function formatCoin(n, { signed = false } = {}) {
  const num = Number(n)
  if (Number.isNaN(num)) return signed ? '0' : '0 सिक्के'
  if (signed) return `${num > 0 ? '+' : ''}${num}`
  return `${num} सिक्के`
}

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function timeAgo(value) {
  if (!value) return ''
  const d = new Date(value)
  const diff = Date.now() - d.getTime()
  if (diff < 60000) return 'अभी अभी'
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins} मिनट पहले`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} घंटे पहले`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days} दिन पहले`
  return formatDate(value)
}

// A job stores one `startTime` Date; the booking form needs the date and the
// time as separate <input type="date"> / <input type="time"> values.
export function splitJobSchedule(value) {
  if (!value) return { date: '', startTime: '' }
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return { date: '', startTime: '' }
  const pad = (n) => String(n).padStart(2, '0')
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    startTime: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  }
}