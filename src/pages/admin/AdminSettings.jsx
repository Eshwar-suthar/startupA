import { useEffect, useState } from 'react'
import { Save, Coins, Building2, Briefcase } from 'lucide-react'
import { getSettings, updateSettings } from '../../services/admin.js'
import { FullPageSpinner } from '../../components/Spinner.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import { useToast } from '../../context/ToastContext.jsx'

function Section({ icon: Icon, title, children }) {
  return (
    <section className="card space-y-4 p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
        <Icon className="h-5 w-5 text-roz-orange" /> {title}
      </h2>
      {children}
    </section>
  )
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
      <span>
        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</span>
        {hint ? <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span> : null}
      </span>
      <input type="checkbox" className="h-5 w-5 accent-roz-orange" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

function Field({ label, children, hint }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  )
}

export default function AdminSettings() {
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [available, setAvailable] = useState(true)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)

  function load() {
    setLoading(true)
    setError('')
    getSettings()
      .then((resp) => {
        setAvailable(true)
        const s = resp?.settings || resp?.data || resp
        setForm({
          platformName: s?.platformName || 'RozWork',
          contactEmail: s?.contactEmail || '',
          contactPhone: s?.contactPhone || '',
          aboutText: s?.aboutText || '',
          jobApprovalRequired: s?.jobApprovalRequired === true,
          adminApplicationApproval: s?.adminApplicationApproval === true,
          maxActiveJobs: s?.maxActiveJobs ?? 50,
          minWalletToPost: s?.minWalletToPost === true,
          coinsPerVerifiedBooking: s?.earningRules?.coinsPerVerifiedBooking ?? 10,
          signupBonusEnabled: s?.earningRules?.signupBonusEnabled === true,
          signupBonusCoins: s?.earningRules?.signupBonusCoins ?? 50,
        })
      })
      .catch((e) => {
        if (e.message.includes('नहीं मिला') || e.message.includes('404') || e.message.includes('मौजूद')) {
          setAvailable(false)
        } else {
          setError(e.message)
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    updateSettings({
      platformName: form.platformName?.trim() || 'RozWork',
      contactEmail: form.contactEmail,
      contactPhone: form.contactPhone,
      aboutText: form.aboutText,
      jobApprovalRequired: form.jobApprovalRequired,
      adminApplicationApproval: form.adminApplicationApproval,
      maxActiveJobs: Number(form.maxActiveJobs || 1),
      minWalletToPost: form.minWalletToPost,
      earningRules: {
        coinsPerVerifiedBooking: Number(form.coinsPerVerifiedBooking || 0),
        signupBonusEnabled: form.signupBonusEnabled,
        signupBonusCoins: Number(form.signupBonusCoins || 0),
      },
    })
      .then(() => {
        showToast('सेटिंग्स सेव हो गईं! ✅', 'success')
        load()
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setSaving(false))
  }

  if (loading) return <FullPageSpinner />
  if (error)
    return (
      <div className="card">
        <ErrorState message={error} onRetry={load} />
      </div>
    )

  if (!available) {
    return (
      <div className="card p-6">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">एडमिन सेटिंग्स</h1>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
          सेटिंग्स एंडपॉइंट अभी उपलब्ध नहीं है।
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">एडमिन सेटिंग्स</h1>

      <form onSubmit={handleSave} className="space-y-6">
        <Section icon={Building2} title="प्लेटफ़ॉर्म">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="प्लेटफ़ॉर्म नाम">
              <input className="input" value={form.platformName || ''} onChange={(e) => setForm({ ...form, platformName: e.target.value })} />
            </Field>
            <Field label="संपर्क ईमेल">
              <input className="input" value={form.contactEmail || ''} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
            </Field>
            <Field label="संपर्क फ़ोन">
              <input className="input" value={form.contactPhone || ''} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
            </Field>
            <Field label="परिचय / बारे में" >
              <input className="input" value={form.aboutText || ''} onChange={(e) => setForm({ ...form, aboutText: e.target.value })} placeholder="छोटा विवरण…" />
            </Field>
          </div>
        </Section>

        <Section icon={Briefcase} title="काम और आवेदन">
          <Toggle
            label="काम पोस्ट पर अनुमोदन अनिवार्य"
            hint="चालू करने पर हर काम एडमिन अनुमोदन के बाद प्रकाशित होता है।"
            checked={form.jobApprovalRequired}
            onChange={(v) => setForm({ ...form, jobApprovalRequired: v })}
          />
          <Toggle
            label="आवेदन पर एडमिन अनुमोदन"
            hint="चालू करने पर नियोक्ता के स्वीकार के बाद भी एडमिन को मंज़ूरी देनी होगी।"
            checked={form.adminApplicationApproval}
            onChange={(v) => setForm({ ...form, adminApplicationApproval: v })}
          />
          <Toggle
            label="काम पोस्ट के लिए वॉलेट ज़रूरी"
            hint="चालू करने पर नियोक्ता को काम पोस्ट करने के लिए न्यूनतम RozCoins चाहिए।"
            checked={form.minWalletToPost}
            onChange={(v) => setForm({ ...form, minWalletToPost: v })}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="अधिकतम सक्रिय काम">
              <input className="input" type="number" min="1" value={form.maxActiveJobs ?? ''} onChange={(e) => setForm({ ...form, maxActiveJobs: e.target.value })} />
            </Field>
          </div>
        </Section>

        <Section icon={Coins} title="RozCoins नियम">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="सत्यापित बुकिंग पर रिवॉर्ड">
              <input className="input" type="number" min="0" value={form.coinsPerVerifiedBooking ?? ''} onChange={(e) => setForm({ ...form, coinsPerVerifiedBooking: e.target.value })} />
            </Field>
            <Field label="साइन-अप बोनस सिक्के">
              <div className="flex items-center gap-2">
                <input className="input" type="number" min="0" disabled={!form.signupBonusEnabled} value={form.signupBonusCoins ?? ''} onChange={(e) => setForm({ ...form, signupBonusCoins: e.target.value })} />
                <input type="checkbox" className="h-4 w-4 shrink-0 accent-roz-orange" checked={form.signupBonusEnabled} onChange={(e) => setForm({ ...form, signupBonusEnabled: e.target.checked })} title="चालू करें" />
              </div>
            </Field>
          </div>
        </Section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'सेव हो रहा है…' : 'सेटिंग्स सेव करें'}
          </button>
        </div>
      </form>
    </div>
  )
}