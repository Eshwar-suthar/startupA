import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, Eye, EyeOff } from 'lucide-react'
import { login as loginRequest } from '../services/auth.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { fieldError } from '../utils/validators.js'
import Logo from '../components/Logo.jsx'

import { roleRedirect } from '../utils/roleRedirect.js'

export default function Login() {
  const { loginAsUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from

  const [form, setForm] = useState({ email: '', password: '' })
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    errs.email = fieldError('email', form.email)
    errs.password = fieldError('password', form.password)
    setErrors(errs)
    if (errs.email || errs.password) return

    setSubmitting(true)
    loginRequest({ email: form.email.trim(), password: form.password })
      .then((resp) => {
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
      <header className="container-x flex h-16 items-center">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 lg:grid-cols-2">
          <div className="relative hidden lg:block">
            <img
              src="/images/login-hero.jpg"
              alt="RozWork मज़दूर"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-0 p-8 text-white">
              <p className="text-2xl font-extrabold leading-snug">काम ढूँढना हो या करवाना — यहीं से शुरू करें।</p>
              <p className="mt-2 text-sm text-white/80">
                अपने इलाके के भरोसेमंद मज़दूर और नियोक्ताओं से जुड़ें।
              </p>
            </div>
          </div>

          <div className="p-8">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">लॉगिन करें</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              अपना अकाउंट जारी रखने के लिए लॉगिन करें।
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label className="label" htmlFor="email">ईमेल</label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  autoComplete="email"
                />
                {errors.email ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.email}</p> : null}
              </div>
              <div>
                <label className="label" htmlFor="password">पासवर्ड</label>
                <div className="relative">
                  <input
                    id="password"
                    type={show ? 'text' : 'password'}
                    className="input pr-11"
                    placeholder="आपका पासवर्ड"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    autoComplete="current-password"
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
              {errors.form ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950 dark:text-red-300">{errors.form}</p>
              ) : null}
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <LogIn className="h-4 w-4" />
                {submitting ? 'लॉगिन हो रहा है…' : 'लॉगिन करें'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <Link to="/forgot-password" className="text-sm font-semibold text-roz-blue hover:underline">
                पासवर्ड भूल गए?
              </Link>
            </div>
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
