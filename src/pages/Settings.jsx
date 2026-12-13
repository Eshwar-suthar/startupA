import { useState } from 'react'
import { KeyRound, Bell, ShieldCheck } from 'lucide-react'
import { changePassword } from '../services/auth.js'
import { updateOwnProfile } from '../services/users.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../context/ToastContext.jsx'
import { fieldError } from '../utils/validators.js'

export default function Settings() {
  const { user, setUser, logout } = useAuth()
  const { showToast } = useToast()

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState({})
  const [pwSaving, setPwSaving] = useState(false)

  const [prefs, setPrefs] = useState({
    notifyEmail: user?.preferences?.notifyEmail !== false,
    notifySms: user?.preferences?.notifySms !== false,
  })
  const [prefsSaving, setPrefsSaving] = useState(false)

  async function savePrefs(e) {
    e.preventDefault()
    setPrefsSaving(true)
    try {
      const resp = await updateOwnProfile({ preferences: prefs })
      const u = resp?.user || resp?.data || resp
      if (u?._id) setUser(u)
      showToast('सेटिंग्स सेव हो गईं! ✅', 'success')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setPrefsSaving(false)
    }
  }

  function handlePw(e) {
    e.preventDefault()
    const errs = {}
    errs.currentPassword = fieldError('required', pw.currentPassword)
    errs.newPassword = fieldError('password', pw.newPassword)
    if (pw.confirm !== pw.newPassword) errs.confirm = 'दोनों पासवर्ड एक जैसे नहीं हैं।'
    setPwErrors(errs)
    if (Object.values(errs).some(Boolean)) return

    setPwSaving(true)
    changePassword({
      currentPassword: pw.currentPassword,
      newPassword: pw.newPassword,
    })
      .then(() => {
        showToast('पासवर्ड बदल दिया गया है।', 'success')
        setPw({ currentPassword: '', newPassword: '', confirm: '' })
      })
      .catch((err) => {
        showToast(err.message, 'error')
        setPwErrors({ form: err.message })
      })
      .finally(() => setPwSaving(false))
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card space-y-5 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
          <Bell className="h-5 w-5 text-roz-blue" /> सूचना प्राथमिकताएं
        </h2>
        <form onSubmit={savePrefs} className="space-y-4">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800">
            <span>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">ईमेल सूचनाएं</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">नए काम, आवेदन और बुकिंग की जानकारी ईमेल पर।</span>
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-roz-orange"
              checked={prefs.notifyEmail}
              onChange={(e) => setPrefs({ ...prefs, notifyEmail: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800">
            <span>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">एसएमएस सूचनाएं</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">महत्वपूर्ण अपडेट मोबाइल पर SMS के ज़रिए।</span>
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-roz-orange"
              checked={prefs.notifySms}
              onChange={(e) => setPrefs({ ...prefs, notifySms: e.target.checked })}
            />
          </label>
          <div className="flex justify-end">
            <button type="submit" disabled={prefsSaving} className="btn-primary">
              {prefsSaving ? 'सेव हो रहा है…' : 'सेटिंग्स सेव करें'}
            </button>
          </div>
        </form>
      </div>

      <div className="card space-y-5 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
          <KeyRound className="h-5 w-5 text-roz-orange" /> पासवर्ड बदलें
        </h2>
        <form onSubmit={handlePw} className="space-y-4">
          <div>
            <label className="label" htmlFor="s-cur">वर्तमान पासवर्ड</label>
            <input
              id="s-cur"
              type="password"
              className="input"
              value={pw.currentPassword}
              onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
              autoComplete="current-password"
            />
            {pwErrors.currentPassword ? (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{pwErrors.currentPassword}</p>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="s-new">नया पासवर्ड</label>
              <input
                id="s-new"
                type="password"
                className="input"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                autoComplete="new-password"
              />
              {pwErrors.newPassword ? (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{pwErrors.newPassword}</p>
              ) : null}
            </div>
            <div>
              <label className="label" htmlFor="s-confirm">पुष्टि करें</label>
              <input
                id="s-confirm"
                type="password"
                className="input"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                autoComplete="new-password"
              />
              {pwErrors.confirm ? (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{pwErrors.confirm}</p>
              ) : null}
            </div>
          </div>
          {pwErrors.form ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950 dark:text-red-300">{pwErrors.form}</p>
          ) : null}
          <div className="flex justify-end">
            <button type="submit" disabled={pwSaving} className="btn-primary">
              <KeyRound className="h-4 w-4" />
              {pwSaving ? 'बदला जा रहा है…' : 'पासवर्ड बदलें'}
            </button>
          </div>
        </form>
      </div>

      <div className="card flex items-center justify-between p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-red-50 p-2.5 text-red-500 dark:bg-red-950">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">डिवाइस से बाहर जाएं</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">इस डिवाइस से लॉग आउट करें।</p>
          </div>
        </div>
        <button type="button" onClick={logout} className="btn-danger btn-sm">
          लॉग आउट
        </button>
      </div>
    </div>
  )
}
