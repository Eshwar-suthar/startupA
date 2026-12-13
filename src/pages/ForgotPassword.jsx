import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, Send, ArrowLeft } from 'lucide-react'
import { forgotPassword } from '../services/auth.js'
import { fieldError } from '../utils/validators.js'
import Logo from '../components/Logo.jsx'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    const err = fieldError('email', email)
    setError(err)
    if (err) return
    setSubmitting(true)
    forgotPassword({ email: email.trim() })
      .then((resp) => setResult(resp || {}))
      .catch((err2) => {
        setError(err2.message)
      })
      .finally(() => setSubmitting(false))
  }

  const resetToken = result?.resetToken
  const resetLink = resetToken
    ? `/reset-password?token=${encodeURIComponent(resetToken)}&email=${encodeURIComponent(email.trim())}`
    : ''

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="container-x flex h-16 items-center">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="card w-full max-w-md p-8">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-roz-orange dark:text-slate-400">
            <ArrowLeft className="h-4 w-4" /> वापस लॉगिन
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-slate-100">पासवर्ड भूल गए?</h1>

          {result ? (
            <div className="mt-6 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950">
              <Mail className="mx-auto h-10 w-10 text-amber-500" />
              {resetToken ? (
                <>
                  <p className="text-center text-sm font-bold text-amber-800 dark:text-amber-200">
                    ईमेल सेवा अभी कॉन्फ़िगर नहीं है।
                  </p>
                  <p className="text-center text-sm text-amber-700 dark:text-amber-300">
                    नीचे दिए गए टोकन से पासवर्ड रीसेट करें। यह टोकन 1 घंटे तक मान्य है।
                  </p>
                  <code className="block break-all rounded-lg bg-white px-3 py-2 text-center text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {resetToken}
                  </code>
                  <Link to={resetLink} className="btn-primary w-full">
                    पासवर्ड रीसेट करें
                  </Link>
                </>
              ) : (
                <>
                  <p className="text-center text-sm font-bold text-amber-800 dark:text-amber-200">
                    ईमेल से पासवर्ड रीसेट अभी उपलब्ध नहीं है।
                  </p>
                  <p className="text-center text-sm text-amber-700 dark:text-amber-300">
                    यदि यह ईमेल पंजीकृत है, तो कृपया सहायता टीम से संपर्क करें ताकि वे आपका पासवर्ड
                    रीसेट कर सकें।
                  </p>
                  <Link to="/contact" className="btn-outline w-full">
                    सहायता से संपर्क करें
                  </Link>
                </>
              )}
            </div>
          ) : (
            <>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                अपना पंजीकृत ईमेल दर्ज करें — पासवर्ड रीसेट के निर्देश मिलेंगे।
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
                  {error ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p> : null}
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  <Send className="h-4 w-4" />
                  {submitting ? 'भेजा जा रहा है…' : 'रीसेट अनुरोध भेजें'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
