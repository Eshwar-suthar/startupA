import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Send, ArrowLeft } from 'lucide-react'
import { forgotPassword } from '../services/auth.js'
import { fieldError } from '../utils/validators.js'
import Logo from '../components/Logo.jsx'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    const err = fieldError('email', email)
    setError(err)
    if (err) return
    setSubmitting(true)
    forgotPassword({ email: email.trim() })
      .then(() => setSent(true))
      .catch((err2) => {
        setError(err2.message)
      })
      .finally(() => setSubmitting(false))
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="container-x flex h-16 items-center">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="card w-full max-w-md p-8">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange">
            <ArrowLeft className="h-4 w-4" /> वापस लॉगिन
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">पासवर्ड भूल गए?</h1>

          {sent ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
              <Mail className="mx-auto h-10 w-10 text-emerald-500" />
              <p className="mt-3 text-sm font-bold text-emerald-700">लिंक भेज दिया गया है!</p>
              <p className="mt-1 text-sm text-emerald-600">
                {email} पर पासवर्ड रीसेट का लिंक भेजा गया है। कृपया इनबॉक्स / स्पैम देखें।
              </p>
            </div>
          ) : (
            <>
              <p className="mt-1 text-sm text-slate-500">
                अपना पंजीकृत ईमेल दर्ज करें — पासवर्ड रीसेट का लिंक मिलेगा।
              </p>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label className="label" htmlFor="fp-email">ईमेल</label>
                  <input
                    id="fp-email"
                    type="email"
                    className="input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  <Send className="h-4 w-4" />
                  {submitting ? 'भेजा जा रहा है…' : 'रीसेट लिंक भेजें'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}