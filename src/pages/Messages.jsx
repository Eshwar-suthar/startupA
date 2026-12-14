import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MessageSquare, RefreshCw } from 'lucide-react'
import { getConversations } from '../services/messages.js'
import ChatWindow from '../components/ChatWindow.jsx'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { timeAgo } from '../utils/format.js'

export default function Messages() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    getConversations()
      .then((resp) => setConversations(resp?.conversations || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function otherParticipant(conv) {
    return conv?.otherUser || conv?.user || conv?.participant || null
  }

  function findContact(id) {
    return conversations.find((c) => otherParticipant(c)?._id === id)
  }

  return (
    <div className="grid h-[calc(100dvh-8rem)] grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[320px_1fr]">
      <aside
        className={`flex flex-col border-r border-slate-200 dark:border-slate-800 ${
          userId ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">संदेश</h1>
          <button type="button" onClick={load} className="btn-ghost btn-sm" aria-label="रिफ्रेश">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-3">
              <RowSkeleton count={5} />
            </div>
          ) : error ? (
            <div className="p-3">
              <ErrorState message={error} onRetry={load} />
            </div>
          ) : conversations.length ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {conversations.map((c) => {
                const other = otherParticipant(c)
                const active = userId === other?._id
                return (
                  <li key={other?._id || c.updatedAt}>
                    <button
                      type="button"
                      onClick={() => navigate(`/messages/${other?._id}`)}
                      className={`flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                        active ? 'bg-orange-50/60 dark:bg-orange-950/40' : ''
                      }`}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-roz-blue text-sm font-extrabold text-white">
                        {(other?.name || '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                            {other?.name || 'संपर्क'}
                          </p>
                          <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                            {timeAgo(c.lastMessage?.createdAt || c.updatedAt || c.createdAt)}
                          </span>
                        </div>
                        {c.unreadCount ? (
                          <span className="mt-0.5 rounded-full bg-roz-orange px-2 py-0.5 text-[10px] font-bold text-white">
                            {c.unreadCount} नए
                          </span>
                        ) : null}
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {c.lastMessage?.text || c.lastMessage || 'कोई संदेश नहीं'}
                        </p>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="p-3">
              <EmptyState
                icon={MessageSquare}
                title="कोई बातचीत नहीं"
                text="किसी मज़दूर या नियोक्ता की प्रोफ़ाइल से संदेश भेजने पर यहाँ बातचीत दिखेगी।"
              />
            </div>
          )}
        </div>
      </aside>

      <section className={userId ? 'flex min-w-0' : 'hidden min-w-0 lg:flex'}>
        {userId ? (
          <ChatWindow
            key={userId}
            otherUser={{
              _id: userId,
              name: otherParticipant(findContact(userId))?.name || 'संपर्क',
              mobile: otherParticipant(findContact(userId))?.mobile,
            }}
            onBack={() => navigate('/messages')}
            poll={5000}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              icon={MessageSquare}
              title="बातचीत चुनें"
              text="बाईं ओर की सूची में से किसी संपर्क से बातचीत खोलें।"
            />
          </div>
        )}
      </section>
    </div>
  )
}
