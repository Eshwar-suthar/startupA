import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, Eye, EyeOff, Mail, Lock, House, LoaderCircle, AlertCircle, X } from 'lucide-react'
import { login as loginRequest } from '../services/auth.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { isEmail, isPassword } from '../utils/validators.js'
import Logo from '../components/Logo.jsx'

import { roleRedirect } from '../utils/roleRedirect.js'

const REMEMBER_KEY = 'rozwork.rememberedEmail'

function readRememberedEmail() {
  try {
    return window.localStorage.getItem(REMEMBER_KEY) || ''
  } catch {
    return ''
  }
}

function saveRememberedEmail(remember, email) {
  try {
    if (remember) window.localStorage.setItem(REMEMBER_KEY, email)
    else window.localStorage.removeItem(REMEMBER_KEY)
  } catch {
    return
  }
}

function validateLogin({ email, password }) {
  const value = String(email || '').trim()
  const secret = String(password || '')
  const errs = {}

  if (!value) errs.email = 'कृपया ईमेल दर्ज करें।'
  else if (!isEmail(value)) errs.email = 'कृपया सही ईमेल पता दर्ज करें।'

  if (!secret) errs.password = 'कृपया पासवर्ड दर्ज करें।'
  else if (!isPassword(secret)) errs.password = 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'

  return errs
}

export default function Login() {
  const { loginAsUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from

  const [rememberedEmail] = useState(readRememberedEmail)
  const [form, setForm] = useState({ email: rememberedEmail, password: '' })
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(Boolean(rememberedEmail))
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: '', form: '' }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const errs = validateLogin(form)
    setErrors({ ...errs, form: '' })
    if (errs.email || errs.password) return

    setSubmitting(true)
    loginRequest({ email: form.email.trim(), password: form.password })
      .then((resp) => {
        saveRememberedEmail(remember, form.email.trim())
        loginAsUser(resp)
        showToast('लॉगिन सफल! स्वागत है 👋', 'success')
        const target = from || roleRedirect(resp.user)
        navigate(target, { replace: true })
      })
      .catch((err) => {
        showToast(err.message, 'error')
        setErrors({ form: err.message })
      })
      .finally(() => setSubmitting(false))
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="container-x hidden h-16 items-center lg:flex">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="card reveal grid w-full max-w-4xl overflow-hidden lg:grid-cols-2">
          <div className="relative hidden min-h-[28rem] lg:block">
            <img
              src="/images/login-hero.jpg"
              alt="RozWork मज़दूर"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
            <div className="absolute left-6 top-6 flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-sm font-bold text-white shadow-sm backdrop-blur">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-roz-orange">
                <House className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              RozWork
            </div>
            <div className="absolute bottom-0 p-8 text-white">
              <p className="text-2xl font-extrabold leading-snug">काम ढूँढना हो या करवाना — यहीं से शुरू करें।</p>
              <p className="mt-2 text-sm text-white/80">
                अपने इलाके के भरोसेमंद मज़दूर और नियोक्ताओं से जुड़ें।
              </p>
            </div>
          </div>

          <div className="reveal p-6 sm:p-8 lg:p-10" style={{ '--reveal-delay': '70ms' }}>
            <div className="mb-6 flex items-center gap-2 lg:hidden">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-roz-orange text-white shadow-sm">
                <House className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-extrabold leading-none text-slate-900 dark:text-white">RozWork</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">भरोसेमंद काम, आसान शुरुआत</p>
              </div>
            </div>

            <h1 className="section-title">लॉगिन करें</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              अपना अकाउंट जारी रखने के लिए लॉगिन करें।
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label className="label" htmlFor="email">ईमेल</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="email"
                    type="email"
                    className="input auth-input pl-10"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                  />
                </div>
                {errors.email ? (
                  <p id="email-error" role="alert" className="field-error">{errors.email}</p>
                ) : null}
              </div>

              <div>
                <label className="label" htmlFor="password">पासवर्ड</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    className="input auth-input pl-10 pr-11"
                    placeholder="आपका पासवर्ड"
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((prev) => !prev)}
                    className="absolute right-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label={show ? 'पासवर्ड छुपाएं' : 'पासवर्ड दिखाएं'}
                    aria-pressed={show}
                    aria-controls="password"
                  >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password ? (
                  <p id="password-error" role="alert" className="field-error">{errors.password}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-roz-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent focus-visible:ring-offset-2 dark:border-slate-600 dark:focus-visible:ring-offset-slate-950"
                  />
                  मुझे याद रखें
                </label>
                <Link to="/forgot-password" className="text-sm font-semibold text-roz-blue hover:underline">
                  पासवर्ड भूल गए?
                </Link>
              </div>

              {errors.form ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{errors.form}</span>
                  <button
                    type="button"
                    onClick={() => setErrors((prev) => ({ ...prev, form: '' }))}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-red-500 transition-colors hover:bg-red-100 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent dark:hover:bg-red-900/50 dark:hover:text-red-200"
                    aria-label="एरर बंद करें"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : null}

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogIn className="h-4 w-4" />}
                {submitting ? 'लॉगिन हो रहा है...' : 'लॉगिन करें'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              अभी अकाउंट नहीं है?{' '}
              <Link to="/register" className="font-bold text-roz-orange hover:underline">
                निःशुल्क जुड़ें
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
