import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, X, Save } from 'lucide-react'
import { createJob, updateJob, getJob } from '../services/jobs.js'
import { getCategories } from '../services/categories.js'
import { fieldError } from '../utils/validators.js'
import { useToast } from '../context/ToastContext.jsx'
import { FullPageSpinner } from '../components/Spinner.jsx'
import ErrorState from '../components/ErrorState.jsx'

const UNITS = ['घंटा', 'दिन', 'टुकड़ा', 'काम', 'स्क्वायर फुट', 'मीटर']

export default function JobForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [loading, setLoading] = useState(isEdit)
  const [error, setError] = useState('')
  const [categories, setCategories] = useState([])
  const [skillsText, setSkillsText] = useState('')
  const [reqs, setReqs] = useState([{ value: '' }])
  const [form, setForm] = useState({
    title: '',
    category: '',
    description: '',
    price: '',
    unit: 'दिन',
    location: '',
    startTime: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getCategories()
      .then((resp) => setCategories(resp?.categories || resp?.data || []))
      .catch(() => setCategories([]))
    if (isEdit) {
      getJob(id)
        .then((resp) => {
          const j = resp?.job || resp?.data || resp
          setForm({
            title: j.title || '',
            category: j.category?.name || j.category || '',
            description: j.description || '',
            price: j.price ?? '',
            unit: j.unit || 'दिन',
            location: j.location || '',
            startTime: j.startTime ? j.startTime.slice(0, 16) : '',
          })
          setSkillsText(j.skill || '')
          setReqs(
            Array.isArray(j.requirements) && j.requirements.length
              ? j.requirements.map((r) => ({ value: r }))
              : [{ value: '' }],
          )
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
    }
  }, [id, isEdit])

  function setReq(i, v) {
    const next = [...reqs]
    next[i].value = v
    setReqs(next)
  }

  function addReq() {
    setReqs([...reqs, { value: '' }])
  }

  function removeReq(i) {
    setReqs(reqs.filter((_, idx) => idx !== i))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    errs.title = fieldError('required', form.title)
    errs.category = fieldError('required', form.category)
    errs.price = form.price === '' || Number(form.price) <= 0 ? 'सही दाम दर्ज करें।' : ''
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    const payload = {
      title: form.title.trim(),
      category: form.category,
      description: form.description.trim(),
      price: Number(form.price),
      location: form.location,
      unit: form.unit || '',
      requirements: reqs.map((r) => r.value).map((v) => v.trim()).filter(Boolean),
      startTime: form.startTime ? new Date(form.startTime).toISOString() : undefined,
      skill: skillsText.trim(),
    }

    setSaving(true)
    const req = isEdit ? updateJob(id, payload) : createJob(payload)
    req
      .then(() => {
        showToast(isEdit ? 'काम अपडेट हो गया! ✅' : 'काम पोस्ट हो गया! 🎉', 'success')
        navigate('/my-jobs')
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  if (loading) return <FullPageSpinner />
  if (error)
    return (
      <div className="card">
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      </div>
    )

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/my-jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange">
        <ArrowLeft className="h-4 w-4" /> मेरे काम
      </Link>

      <form onSubmit={handleSubmit} className="card space-y-5 p-6">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          {isEdit ? 'काम संपादित करें' : 'नया काम पोस्ट करें'}
        </h1>

        <div>
          <label className="label" htmlFor="j-title">काम का शीर्षक</label>
          <input
            id="j-title"
            className="input"
            placeholder="जैसे घर की पेंटिंग का काम"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          {errors.title ? <p className="mt-1 text-xs text-red-600">{errors.title}</p> : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="j-cat">कैटेगरी</label>
            <select
              id="j-cat"
              className="input"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="">कैटेगरी चुनें</option>
              {categories.map((c) => (
                <option key={c._id || c.name} value={c.name || c.title}>
                  {c.name || c.title}
                </option>
              ))}
            </select>
            {errors.category ? <p className="mt-1 text-xs text-red-600">{errors.category}</p> : null}
          </div>
          <div>
            <label className="label" htmlFor="j-loc">जगह / शहर</label>
            <input
              id="j-loc"
              className="input"
              placeholder="जैसे दिल्ली, करोल बाग"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="j-price">दाम (₹)</label>
            <input
              id="j-price"
              type="number"
              min="1"
              className="input"
              placeholder="जैसे 1500"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            {errors.price ? <p className="mt-1 text-xs text-red-600">{errors.price}</p> : null}
          </div>
          <div>
            <label className="label" htmlFor="j-unit">दाम की इकाई</label>
            <select
              id="j-unit"
              className="input"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="j-start">काम कब शुरू करना है?</label>
            <input
              id="j-start"
              type="datetime-local"
              className="input"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="j-desc">काम का विवरण</label>
          <textarea
            id="j-desc"
            rows={5}
            className="input resize-none"
            placeholder="काम की पूरी जानकारी लिखें — क्या करना है, कितने लोग चाहिए, आदि।"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div>
          <label className="label" htmlFor="j-skills">आवश्यक कौशल (कॉमा से अलग करें)</label>
          <input
            id="j-skills"
            className="input"
            placeholder="जैसे इलेक्ट्रीशियन, पेंटिंग"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
          />
        </div>

        <div>
          <label className="label">आवश्यकताएं / शर्तें</label>
          <div className="space-y-2">
            {reqs.map((r, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className="input"
                  placeholder="जैसे अपना टूल लाना है"
                  value={r.value}
                  onChange={(e) => setReq(i, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeReq(i)}
                  disabled={reqs.length === 1}
                  className="btn-outline btn-sm shrink-0 self-center disabled:opacity-40"
                  aria-label="हटाएं"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addReq} className="btn-outline btn-sm mt-2">
            <Plus className="h-4 w-4" /> आवश्यकता जोड़ें
          </button>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => navigate(-1)} className="btn-outline">
            रद्द करें
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'सेव हो रहा है…' : isEdit ? 'अपडेट करें' : 'काम पोस्ट करें'}
          </button>
        </div>
      </form>
    </div>
  )
}
