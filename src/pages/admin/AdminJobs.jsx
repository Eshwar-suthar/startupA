import { useEffect, useState } from 'react'
import { Check, X, Ban, Star, Trash2, Briefcase } from 'lucide-react'
import { getJobs, updateJob } from '../../services/admin.js'
import { deleteJob } from '../../services/jobs.js'
import { formatINR, formatDate } from '../../utils/format.js'
import { JOB_STATUS } from '../../utils/status.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Modal from '../../components/Modal.jsx'
import { useToast } from '../../context/ToastContext.jsx'

export default function AdminJobs() {
  const { showToast } = useToast()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    getJobs({ limit: 20 })
      .then((resp) => setJobs(resp?.jobs || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function act(j, status) {
    setBusy(j._id)
    updateJob(j._id, { status })
      .then(() => {
        showToast('काम अपडेट हो गया।', 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  function feature(j) {
    setBusy(j._id)
    updateJob(j._id, { featured: !j.featured })
      .then(() => {
        showToast(j.featured ? 'फ़ीचर्ड हटाया गया।' : 'काम फ़ीचर्ड कर दिया गया।', 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  function handleDelete() {
    if (!confirmDelete) return
    setBusy(confirmDelete._id)
    deleteJob(confirmDelete._id)
      .then(() => {
        showToast('काम हटा दिया गया।', 'success')
        setConfirmDelete(null)
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setBusy(null))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">काम प्रबंधन</h1>

      {loading ? (
        <RowSkeleton count={10} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : jobs.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3">काम</th>
                <th className="px-4 py-3">दाम</th>
                <th className="px-4 py-3">स्थिति</th>
                <th className="px-4 py-3">फ़ीचर्ड</th>
                <th className="px-4 py-3 text-right">कार्य</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((j) => {
                const st = JOB_STATUS[j.status] || { label: j.status, cls: 'bg-slate-100 text-slate-600' }
                return (
                  <tr key={j._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{j.title}</p>
                      <p className="text-xs text-slate-400">
                        {j.employer?.name || '—'} · {formatDate(j.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatINR(j.price)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      {j.featured ? (
                        <span className="badge bg-purple-100 text-purple-700">
                          <Star className="h-3 w-3" /> फ़ीचर्ड
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">नहीं</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {j.status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={busy === j._id}
                            onClick={() => act(j, 'approved')}
                            className="btn-ghost btn-sm text-emerald-600"
                            title="स्वीकृत करें"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        ) : null}
                        {j.status !== 'rejected' ? (
                          <button
                            type="button"
                            disabled={busy === j._id}
                            onClick={() => act(j, 'rejected')}
                            className="btn-ghost btn-sm text-red-600"
                            title="अस्वीकृत करें"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        ) : null}
                        {j.status === 'approved' ? (
                          <button
                            type="button"
                            disabled={busy === j._id}
                            onClick={() => act(j, 'suspended')}
                            className="btn-ghost btn-sm text-amber-600"
                            title="निलंबित करें"
                          >
                            <Ban className="h-4 w-4" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={busy === j._id}
                          onClick={() => feature(j)}
                          className="btn-ghost btn-sm text-purple-600"
                          title="फ़ीचर्ड टॉगल"
                        >
                          <Star className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busy === j._id}
                          onClick={() => setConfirmDelete(j)}
                          className="btn-ghost btn-sm text-red-600"
                          title="हटाएं"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={Briefcase} title="कोई काम नहीं" text="अभी कोई काम पोस्ट नहीं हुआ।" />
        </div>
      )}

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="काम हटाएं"
        size="sm"
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>
              रद्द करें
            </button>
            <button type="button" className="btn-danger" onClick={handleDelete} disabled={busy === confirmDelete?._id}>
              <Trash2 className="h-4 w-4" /> हटाएं
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          क्या आप <strong>{confirmDelete?.title}</strong> को पूरी तरह हटाना चाहते हैं?
        </p>
      </Modal>
    </div>
  )
}