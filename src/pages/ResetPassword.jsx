import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound, Eye, EyeOff, ArrowLeft } from 'lucide-react'
import { resetPassword } from '../services/auth.js'
import { fieldError } from '../utils/validators.js'
import { useToast } from '../context/ToastContext.jsx'
import Logo from '../components/Logo.jsx'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || searchParams.get('otp') || ''
  const queryEmail = searchParams.get('email') || ''
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [email, setEmail] = useState(queryEmail)
  const [form, setForm] = useState({ password: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    errs.email = fieldError('email', email)
    errs.password = fieldError('password', form.password)
    if (form.confirm !== form.password) errs.confirm = 'दोनों पासवर्ड एक जैसे नहीं हैं।'
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setSubmitting(true)
    resetPassword({ email: email.trim(), token, newPassword: form.password })
      .then(() => {
        showToast('पासवर्ड बदल दिया गया है! अब लॉगिन करें।', 'success')
        navigate('/login', { replace: true })
      })
      .catch((err) => {
        setErrors({ form: err.message })
        showToast(err.message, 'error')
      })
      .finally(() => setSubmitting(false))
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="container-x flex h-16 items-center">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="card w-full max-w-md p-8">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">नया पासवर्ड सेट करें</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">अपना नया पासवर्ड दर्ज करें।</p>

          {!token ? (
            <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              रीसेट टोकन नहीं मिला। कृपया अपने ईमेल के लिंक से दोबारा जुड़ें या{' '}
              <Link to="/forgot-password" className="font-bold underline">
                फिर से अनुरोध करें
              </Link>
              ।
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {!queryEmail ? (
                <div>
                  <label className="label" htmlFor="rp-email">ईमेल</label>
                  <input
                    id="rp-email"
                    type="email"
                    className="input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {errors.email ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.email}</p> : null}
                </div>
              ) : null}
              <div>
                <label className="label" htmlFor="rp-pass">नया पासवर्ड</label>
                <div className="relative">
                  <input
                    id="rp-pass"
                    type={show ? 'text' : 'password'}
                    className="input pr-11"
                    placeholder="कम से कम 6 अक्षर"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label={show ? 'पासवर्ड छुपाएं' : 'पासवर्ड दिखाएं'}
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.password}</p> : null}
              </div>
              <div>
                <label className="label" htmlFor="rp-confirm">पासवर्ड फिर से लिखें</label>
                <input
                  id="rp-confirm"
                  type={show ? 'text' : 'password'}
                  className="input"
                  placeholder="पासवर्ड दोबारा"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                />
                {errors.confirm ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.confirm}</p> : null}
              </div>
              {errors.form ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950 dark:text-red-300">{errors.form}</p>
              ) : null}
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <KeyRound className="h-4 w-4" />
                {submitting ? 'बदला जा रहा है…' : 'पासवर्ड बदलें'}
              </button>
            </form>
          )}

          <div className="mt-6">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange dark:text-slate-400">
              <ArrowLeft className="h-4 w-4" /> लॉगिन पर जाएं
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
