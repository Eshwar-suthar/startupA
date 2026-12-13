import { useEffect, useRef, useState } from 'react'
import { Send, ArrowLeft } from 'lucide-react'
import { getMessages, sendMessage } from '../services/messages.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { formatDateTime } from '../utils/format.js'
import { FullPageSpinner } from './Spinner.jsx'
import ErrorState from './ErrorState.jsx'

export default function ChatWindow({ otherUser, onBack, poll = 5000 }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  function load() {
    if (!otherUser?._id) return
    setLoading(true)
    setError('')
    getMessages(otherUser._id)
      .then((resp) => setMessages(resp?.messages || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherUser?._id])

  useEffect(() => {
    if (!otherUser?._id || !poll) return undefined
    const timer = setInterval(load, poll)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherUser?._id, poll])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleSend(e) {
    e.preventDefault()
    const body = text.trim()
    if (!body) return
    setSending(true)
    sendMessage({ to: otherUser._id, text: body })
      .then(() => {
        setText('')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSending(false))
  }

  if (loading && !messages.length) return <FullPageSpinner />
  if (error && !messages.length)
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
          {onBack ? (
            <button type="button" onClick={onBack} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden" aria-label="वापस">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : null}
          <div>
            <p className="font-bold text-slate-900 dark:text-slate-100">{otherUser?.name || 'संपर्क'}</p>
            <p className="text-xs text-slate-400 dark:text-slate-500">संदेश</p>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center p-4">
          <ErrorState message={error} onRetry={load} />
        </div>
      </div>
    )

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        {onBack ? (
          <button type="button" onClick={onBack} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden" aria-label="वापस">
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : null}
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-roz-orange to-roz-blue text-sm font-extrabold text-white">
          {(otherUser?.name || '?').charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-bold text-slate-900 dark:text-slate-100">{otherUser?.name || 'संपर्क'}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500">{otherUser?.mobile ? `+91 ${otherUser.mobile}` : 'ऑनलाइन'}</p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950">
        {messages.length ? (
          messages.map((m) => {
            const mine = m.sender?._id === user?._id || m.from?._id === user?._id
            return (
              <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                    mine ? 'bg-roz-orange text-white' : 'bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                  }`}
                >
                  <p>{m.text}</p>
                  <p className={`mt-1 text-[10px] ${mine ? 'text-orange-100' : 'text-slate-400 dark:text-slate-500'}`}>
                    {formatDateTime(m.createdAt)}
                  </p>
                </div>
              </div>
            )
          })
        ) : (
          <p className="py-10 text-center text-sm text-slate-400 dark:text-slate-500">
            कोई संदेश नहीं। बातचीत शुरू करें!
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="संदेश लिखें…"
          className="input"
        />
        <button type="submit" disabled={sending || !text.trim()} className="btn-primary shrink-0">
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">भेजें</span>
        </button>
      </form>
    </div>
  )
}
