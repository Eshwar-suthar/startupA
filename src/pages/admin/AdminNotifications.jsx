import { useEffect, useState } from 'react'
import { Bell, Send, RefreshCw } from 'lucide-react'
import { getNotifications } from '../../services/notifications.js'
import { broadcast } from '../../services/admin.js'
import { timeAgo } from '../../utils/format.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import { useToast } from '../../context/ToastContext.jsx'

const AUDIENCES = [
  { value: 'all', label: 'सभी को' },
  { value: 'workers', label: 'मज़दूर' },
  { value: 'employers', label: 'नियोक्ता' },
]

export default function AdminNotifications() {
  const { showToast } = useToast()
  const [form, setForm] = useState({ title: '', message: '', audience: 'all' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    getNotifications({ limit: 20 })
      .then((resp) => setItems(resp?.notifications || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function handleSend(e) {
    e.preventDefault()
    const errs = {}
    if (form.title.trim().length < 3) errs.title = 'शीर्षक कम से कम 3 अक्षर का हो।'
    if (form.message.trim().length < 5) errs.message = 'संदेश कम से कम 5 अक्षर का हो।'
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setSending(true)
    const role = form.audience === 'all' ? undefined : form.audience === 'workers' ? 'worker' : 'employer'
    broadcast({ title: form.title.trim(), message: form.message.trim(), role })
      .then(() => {
        showToast('सूचना प्रसारित हो गई! 📣', 'success')
        setForm({ title: '', message: '', audience: 'all' })
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSending(false))
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">सूचनाएं</h1>

      <form onSubmit={handleSend} className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Bell className="h-5 w-5 text-roz-orange" /> नई सूचना प्रसारित करें
        </h2>
        <div>
          <label className="label" htmlFor="nt-title">शीर्षक</label>
          <input
            id="nt-title"
            className="input"
            placeholder="जैसे नई सुविधा आ गई है!"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          {errors.title ? <p className="mt-1 text-xs text-red-600">{errors.title}</p> : null}
        </div>
        <div>
          <label className="label" htmlFor="nt-msg">संदेश</label>
          <textarea
            id="nt-msg"
            rows={3}
            className="input resize-none"
            placeholder="सूचना का पूरा संदेश लिखें…"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
          />
          {errors.message ? <p className="mt-1 text-xs text-red-600">{errors.message}</p> : null}
        </div>
        <div>
          <label className="label" htmlFor="nt-aud">किसको भेजें</label>
          <select
            id="nt-aud"
            className="input"
            value={form.audience}
            onChange={(e) => setForm({ ...form, audience: e.target.value })}
          >
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>{a.label}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={sending} className="btn-primary">
            <Send className="h-4 w-4" />
            {sending ? 'भेजा जा रहा है…' : 'प्रसारित करें'}
          </button>
        </div>
      </form>

      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">हाल की सूचनाएं</h2>
          <button type="button" onClick={load} className="btn-ghost btn-sm" aria-label="रिफ्रेश">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">
          {loading ? (
            <RowSkeleton count={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : items.length ? (
            <ul className="divide-y divide-slate-100">
              {items.map((n) => (
                <li key={n._id} className="flex items-start gap-3 py-3">
                  <div className="mt-0.5 rounded-lg bg-orange-50 p-1.5 text-roz-orange">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-800">{n.title || n.message}</p>
                    {n.title && n.message ? (
                      <p className="text-sm text-slate-500">{n.message}</p>
                    ) : null}
                    <p className="mt-0.5 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Bell} title="कोई सूचना नहीं" text="अभी कोई प्रसारित सूचना नहीं।" />
          )}
        </div>
      </div>
    </div>
  )
}