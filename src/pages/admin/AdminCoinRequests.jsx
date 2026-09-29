import { useEffect, useState } from 'react'
import { Coins, CheckCircle2, XCircle, Search } from 'lucide-react'
import { getCoinRequests, reviewCoinRequest } from '../../services/admin.js'
import { formatDateTime } from '../../utils/format.js'
import { statusBadge } from '../../utils/status.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Modal from '../../components/Modal.jsx'
import { useToast } from '../../context/ToastContext.jsx'

export default function AdminCoinRequests() {
  const { showToast } = useToast()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('pending')

  const [modal, setModal] = useState(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  function load(extra = {}) {
    setLoading(true)
    setError('')
    getCoinRequests({ status: extra.status || status || undefined, limit: 50 })
      .then((r) => setRequests(r?.requests || r?.data || r || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function review(action) {
    setSaving(true)
    reviewCoinRequest(modal._id, { action, note })
      .then(() => {
        showToast(action === 'approve' ? 'सिक्के जोड़ दिए गए।' : 'अनुरोध अस्वीकृत किया गया।', 'success')
        setModal(null)
        setNote('')
        load({ status })
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">सिक्का अनुरोध</h1>
        <div className="flex items-center gap-2">
          {[
            { value: 'pending', label: 'लंबित' },
            { value: 'approved', label: 'स्वीकृत' },
            { value: 'rejected', label: 'अस्वीकृत' },
            { value: '', label: 'सभी' },
          ].map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                setStatus(o.value)
                load({ status: o.value })
              }}
              className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors ${
                status === o.value
                  ? 'bg-roz-orange text-white'
                  : 'bg-white text-slate-600 shadow-sm hover:bg-orange-50 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Search className="h-5 w-5 text-roz-blue" /> अनुरोध सूची
          </h2>
          <p className="text-xs text-slate-400">1 सिक्का = ₹10 · भुगतान एडमिन के खाते में मिलने की पुष्टि करके सिक्के जोड़ें।</p>
        </div>

        <div className="mt-4">
          {loading ? (
            <RowSkeleton count={8} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load()} />
          ) : requests.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800">
                    <th className="px-4 py-3">यूज़र</th>
                    <th className="px-4 py-3">सिक्के</th>
                    <th className="px-4 py-3">राशि</th>
                    <th className="px-4 py-3">स्थिति</th>
                    <th className="px-4 py-3">दिनांक</th>
                    <th className="px-4 py-3">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {requests.map((rq) => {
                    const st = statusBadge('coinrequest', rq.status)
                    return (
                      <tr key={rq._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{rq.user?.name || '—'}</p>
                          <p className="text-xs text-slate-400">{rq.user?.mobile}</p>
                        </td>
                        <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-slate-100">{rq.coins}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">₹{rq.price}</td>
                        <td className="px-4 py-3"><span className={`badge ${st.cls}`}>{st.label}</span></td>
                        <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(rq.createdAt)}</td>
                        <td className="px-4 py-3">
                          {rq.status === 'pending' ? (
                            <button
                              type="button"
                              className="btn-outline !px-3 !py-1.5 text-xs"
                              onClick={() => {
                                setModal(rq)
                                setNote('')
                              }}
                            >
                              निर्णय करें
                            </button>
                          ) : rq.adminNote ? (
                            <span className="text-xs text-slate-400">{rq.adminNote}</span>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={Coins} title="कोई अनुरोध नहीं" text="चुनी गई स्थिति में कोई अनुरोध नहीं मिला।" />
          )}
        </div>
      </div>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title="अनुरोध का निर्णय"
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setModal(null)} disabled={saving}>रद्द करें</button>
            <button type="button" className="btn-danger" onClick={() => review('reject')} disabled={saving}>
              <XCircle className="h-4 w-4" /> अस्वीकृत करें
            </button>
            <button type="button" className="btn-primary" onClick={() => review('approve')} disabled={saving}>
              <CheckCircle2 className="h-4 w-4" /> {saving ? 'कर रहे हैं…' : 'स्वीकृत करें + सिक्के जोड़ें'}
            </button>
          </>
        }
      >
        {modal ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {modal.user?.name} ({modal.user?.mobile})
              </p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                अनुरोध: <b>{modal.coins} सिक्के</b> · राशि: <b>₹{modal.price}</b>
              </p>
              <p className="mt-1 text-xs text-slate-400">भेजा: {formatDateTime(modal.createdAt)}</p>
            </div>
            <div>
              <label className="label">नोट (यूज़र को दिखेगा)</label>
              <textarea
                className="input min-h-[80px]"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="जैसे: भुगतान मिल गया।"
              />
            </div>
            <p className="text-xs text-amber-600 dark:text-amber-400">
              स्वीकृत करने पर {modal.coins} सिक्के उपयोगकर्ता के वॉलेट में जुड़ जाएंगे (लेन-देन रिकॉर्ड के साथ)।
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}