import { useEffect, useState } from 'react'
import { Tags, Plus, Pencil, Trash2, Save, X } from 'lucide-react'
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../../services/admin.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'
import Modal from '../../components/Modal.jsx'
import { useToast } from '../../context/ToastContext.jsx'

export default function AdminCategories() {
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', icon: '' })
  const [formError, setFormError] = useState({})
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)

  function load() {
    setLoading(true)
    setError('')
    getCategories({ limit: 50 })
      .then((resp) => setItems(resp?.categories || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function openCreate() {
    setEditing({ _id: null })
    setForm({ name: '', description: '', icon: '' })
    setFormError({})
  }

  function openEdit(c) {
    setEditing(c)
    setForm({ name: c.name || '', description: c.description || '', icon: c.icon || '' })
    setFormError({})
  }

  function handleSave(e) {
    e.preventDefault()
    if (form.name.trim().length < 2) {
      setFormError({ name: 'नाम कम से कम 2 अक्षर का होना चाहिए।' })
      return
    }
    setSaving(true)
    const payload = { name: form.name.trim(), description: form.description.trim(), icon: form.icon.trim() }
    const req = editing?._id ? updateCategory(editing._id, payload) : createCategory(payload)
    req
      .then(() => {
        showToast('कैटेगरी सेव हो गई।', 'success')
        setEditing(null)
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  function handleDelete() {
    if (!confirmDelete) return
    setSaving(true)
    deleteCategory(confirmDelete._id)
      .then(() => {
        showToast('कैटेगरी हटा दी गई।', 'success')
        setConfirmDelete(null)
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">कैटेगरीज़</h1>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> नई कैटेगरी
        </button>
      </div>

      {loading ? (
        <RowSkeleton count={8} />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : items.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <div key={c._id || c.name} className="card flex items-center gap-3 p-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-roz-orange">
                {c.icon ? <span className="text-lg">{c.icon}</span> : <Tags className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-800 dark:text-slate-100">{c.name}</p>
                <p className="truncate text-xs text-slate-400">{c.description || `${c.jobsCount || 0} काम`}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => openEdit(c)} className="btn-ghost btn-sm" title="संपादित करें">
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setConfirmDelete(c)} className="btn-ghost btn-sm text-red-600" title="हटाएं">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState icon={Tags} title="कोई कैटेगरी नहीं" text="नई कैटेगरी बनाएं।" actionLabel="कैटेगरी बनाएं" onAction={openCreate} />
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?._id ? 'कैटेगरी संपादित करें' : 'नई कैटेगरी'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label" htmlFor="cat-name">नाम</label>
            <input
              id="cat-name"
              className="input"
              placeholder="जैसे प्लंबिंग"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            {formError.name ? <p className="mt-1 text-xs text-red-600">{formError.name}</p> : null}
          </div>
          <div>
            <label className="label" htmlFor="cat-icon">आइकन (इमोजी)</label>
            <input
              id="cat-icon"
              className="input"
              placeholder="जैसे 🔧 (वैकल्पिक)"
              value={form.icon}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="cat-desc">विवरण</label>
            <textarea
              id="cat-desc"
              rows={2}
              className="input resize-none"
              placeholder="संक्षिप्त विवरण (वैकल्पिक)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-outline">
              <X className="h-4 w-4" /> रद्द करें
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'सेव हो रहा है…' : 'सेव करें'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="कैटेगरी हटाएं"
        size="sm"
        footer={
          <>
            <button type="button" className="btn-outline" onClick={() => setConfirmDelete(null)}>
              रद्द करें
            </button>
            <button type="button" className="btn-danger" onClick={handleDelete} disabled={saving}>
              <Trash2 className="h-4 w-4" /> हटाएं
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          क्या आप <strong>{confirmDelete?.name}</strong> को हटाना चाहते हैं? संबंधित काम भी
          प्रभावित हो सकते हैं।
        </p>
      </Modal>
    </div>
  )
}