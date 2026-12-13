import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, Eye, EyeOff, HardHat, Building2 } from 'lucide-react'
import { register as registerRequest } from '../services/auth.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { fieldError } from '../utils/validators.js'
import Logo from '../components/Logo.jsx'

import { roleRedirect } from '../utils/roleRedirect.js'

export default function Register() {
  const { loginAsUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    password: '',
    role: 'worker',
  })
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    errs.name = fieldError('name', form.name)
    errs.mobile = fieldError('mobile', form.mobile)
    errs.email = fieldError('email', form.email)
    errs.password = fieldError('password', form.password)
    setErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setSubmitting(true)
    registerRequest({
      name: form.name.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    })
      .then((resp) => {
        loginAsUser(resp)
        showToast('अकाउंट बन गया! स्वागत है 🎉', 'success')
        navigate(roleRedirect(resp.user), { replace: true })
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
              src="/images/register-hero.jpg"
              alt="RozWork मज़दूर"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-0 p-8 text-white">
              <p className="text-2xl font-extrabold leading-snug">हर हुनर की कद्र, हर काम का दाम।</p>
              <p className="mt-2 text-sm text-white/80">
                मज़दूर बनकर काम पाइए, या नियोक्ता बनकर भरोसेमंद मज़दूर चुनिए।
              </p>
            </div>
          </div>

          <div className="p-8">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">नया अकाउंट बनाएं</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              कुछ ही मिनटों में RozWork से जुड़ें — बिल्कुल मुफ़्त।
            </p>

            <div className="mt-6">
              <label className="label">मैं एक…</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'worker', icon: HardHat, label: 'मज़दूर', sub: 'काम करता हूं' },
                  { key: 'employer', icon: Building2, label: 'नियोक्ता', sub: 'काम करवाता हूं' },
                ].map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setForm({ ...form, role: o.key })}
                    className={`rounded-xl border-2 p-3 text-left transition-colors ${
                      form.role === o.key
                        ? 'border-roz-orange bg-orange-50 dark:bg-orange-950/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
                    }`}
                  >
                    <o.icon
                      className={`h-6 w-6 ${form.role === o.key ? 'text-roz-orange' : 'text-slate-400'}`}
                    />
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">{o.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{o.sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label className="label" htmlFor="rname">पूरा नाम</label>
                <input
                  id="rname"
                  className="input"
                  placeholder="जैसे राम शर्मा"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  autoComplete="name"
                />
                {errors.name ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p> : null}
              </div>
              <div>
                <label className="label" htmlFor="rmobile">मोबाइल नंबर</label>
                <input
                  id="rmobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  className="input"
                  placeholder="10 अंकों का मोबाइल नंबर"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '') })}
                  autoComplete="tel"
                />
                {errors.mobile ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.mobile}</p> : null}
              </div>
              <div>
                <label className="label" htmlFor="remail">ईमेल</label>
                <input
                  id="remail"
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
                <label className="label" htmlFor="rpassword">पासवर्ड</label>
                <div className="relative">
                  <input
                    id="rpassword"
                    type={show ? 'text' : 'password'}
                    className="input pr-11"
                    placeholder="कम से कम 6 अक्षर"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    autoComplete="new-password"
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
                <UserPlus className="h-4 w-4" />
                {submitting ? 'अकाउंट बन रहा है…' : 'अकाउंट बनाएं'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              पहले से अकाउंट है?{' '}
              <Link to="/login" className="font-bold text-roz-blue hover:underline">
                लॉगिन करें
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
