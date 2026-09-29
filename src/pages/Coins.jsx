import { useEffect, useState } from 'react'
import { Coins as CoinsIcon, PlusCircle, History, Clock, Info, HelpCircle } from 'lucide-react'
import { getWallet } from '../services/wallet.js'
import { getCoinRequests, createCoinRequest } from '../services/coins.js'
import { formatDateTime } from '../utils/format.js'
import { statusBadge } from '../utils/status.js'
import { RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useToast } from '../context/ToastContext.jsx'

const RATE = 10

export default function Coins() {
  const { showToast } = useToast()
  const [wallet, setWallet] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [coins, setCoins] = useState('')
  const [saving, setSaving] = useState(false)

  function load() {
    setLoading(true)
    setError('')
    Promise.all([getWallet(), getCoinRequests()])
      .then(([w, r]) => {
        setWallet(w?.wallet || w?.data || w)
        setRequests(r?.requests || r?.data || r || [])
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function submitRequest(e) {
    e.preventDefault()
    const c = Number(coins)
    if (!Number.isInteger(c) || c <= 0) {
      showToast('सिक्कों की संख्या सही लिखें।', 'error')
      return
    }
    setSaving(true)
    createCoinRequest({ coins: c })
      .then(() => {
        showToast('अनुरोध भेज दिया गया। एडमिन भुगतान पुष्टि के बाद सिक्के जोड़ेंगे।', 'success')
        setCoins('')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  const amount = coins && Number.isInteger(Number(coins)) ? Number(coins) * RATE : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">सिक्के (RozCoins)</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card flex items-center gap-4 p-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-roz-orange dark:bg-orange-950">
            <CoinsIcon className="h-7 w-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">आपका बैलेंस</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{wallet?.balance ?? '—'}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4 p-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950">
            <Info className="h-7 w-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">सिक्का दर</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">1 सिक्का = ₹{RATE}</p>
          </div>
        </div>

        <div className="card flex items-center gap-4 p-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950">
            <HelpCircle className="h-7 w-7" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">कुल खरीदे गए</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{wallet?.purchased ?? '—'}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <PlusCircle className="h-5 w-5 text-roz-blue" /> सिक्के खरीदें
          </h2>
          <form onSubmit={submitRequest} className="mt-4 space-y-4">
            <div>
              <label className="label">सिक्कों की संख्या</label>
              <input
                className="input"
                type="number"
                min="1"
                inputMode="numeric"
                value={coins}
                onChange={(e) => setCoins(e.target.value)}
                placeholder="जैसे 50"
              />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800">
              <span className="text-slate-500 dark:text-slate-400">भुगतान राशि: </span>
              <span className="font-extrabold text-slate-900 dark:text-slate-100">₹{amount}</span>
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? 'भेजा जा रहा है…' : 'अनुरोध भेजें'}
            </button>
          </form>

          <div className="mt-4 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            <p className="font-bold">सिक्के कैसे मिलेंगे?</p>
            <p>1. ऊपर सिक्कों की संख्या लिखकर अनुरोध भेजें।</p>
            <p>2. दिखाई गई राशि (₹{amount}) एडमिन को भेजें और उन्हें सूचित करें।</p>
            <p>3. एडमिन भुगतान की पुष्टि करके सिक्के आपके खाते में जोड़ देगा।</p>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Clock className="h-5 w-5 text-roz-blue" /> मेरे अनुरोध
          </h2>
          <div className="mt-4">
            {loading ? (
              <RowSkeleton count={4} />
            ) : error ? (
              <ErrorState message={error} onRetry={load} />
            ) : requests.length ? (
              <ul className="space-y-3">
                {requests.map((rq) => {
                  const st = statusBadge('coinrequest', rq.status)
                  return (
                    <li key={rq._id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-slate-900 dark:text-slate-100">{rq.coins} सिक्के</p>
                        <span className={`badge ${st.cls}`}>{st.label}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">₹{rq.price}</p>
                      <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{formatDateTime(rq.createdAt)}</p>
                      {rq.adminNote ? (
                        <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          नोट: {rq.adminNote}
                        </p>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState icon={History} title="कोई अनुरोध नहीं" text="अभी तक आपने सिक्के खरीदने का अनुरोध नहीं भेजा।" />
            )}
          </div>
        </section>
      </div>
    </div>
  )
}