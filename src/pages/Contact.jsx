import { useState } from 'react'
import { Mail, Phone, MessageCircle, Clock, Send } from 'lucide-react'
import { useToast } from '../context/ToastContext.jsx'

export default function Contact() {
  const { showToast } = useToast()
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})

  function handleSubmit(e) {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = 'नाम आवश्यक है।'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'सही ईमेल दर्ज करें।'
    if (form.message.trim().length < 10) errs.message = 'संदेश कम से कम 10 अक्षर का हो।'
    setErrors(errs)
    if (Object.keys(errs).length) return

    const subject = encodeURIComponent(`RozWork संपर्क — ${form.name.trim()}`)
    const body = encodeURIComponent(
      `${form.message.trim()}\n\n— ${form.name.trim()} (${form.email.trim()})`
    )
    window.location.href = `mailto:support@rozwork.in?subject=${subject}&body=${body}`
    showToast('आपका ईमेल ऐप खुल रहा है — संदेश वहाँ से भेजें।', 'info')
  }

  return (
    <div className="container-x py-10 sm:py-14">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div>
          <div className="relative h-52 overflow-hidden rounded-2xl shadow-sm sm:h-64">
            <img
              src="/images/contact-1.jpg"
              alt="RozWork समर्थन"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/10 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <h1 className="text-3xl font-extrabold">संपर्क करें</h1>
              <p className="mt-1 text-sm text-white/85">
                कोई सवाल, सुझाव या शिकायत? हमें बताएं — हम आपकी मदद के लिए तैयार हैं।
              </p>
            </div>
          </div>
          <div className="mt-8 space-y-4">
            {[
              { icon: Phone, title: 'फ़ोन / व्हाट्सऐप', value: 'जल्द उपलब्ध होगा' },
              { icon: Mail, title: 'ईमेल', value: 'support@rozwork.in' },
              { icon: MessageCircle, title: 'सपोर्ट टाइमिंग', value: 'सुबह 9 बजे – रात 9 बजे, 7 दिन' },
              { icon: Clock, title: 'आपातकालीन हेल्पलाइन', value: 'काम के दौरान भी सपोर्ट उपलब्ध' },
            ].map((c) => (
              <div key={c.title} className="flex items-start gap-4 rounded-xl bg-white border border-slate-200 p-4 shadow-sm">
                <div className="rounded-xl bg-blue-50 p-3 text-roz-blue">
                  <c.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{c.title}</p>
                  <p className="text-sm text-slate-500">{c.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card h-fit p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">हमें संदेश भेजें</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="cname">नाम</label>
              <input
                id="cname"
                className="input"
                placeholder="आपका नाम"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              {errors.name ? <p className="mt-1 text-xs text-red-600">{errors.name}</p> : null}
            </div>
            <div>
              <label className="label" htmlFor="cemail">ईमेल</label>
              <input
                id="cemail"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {errors.email ? <p className="mt-1 text-xs text-red-600">{errors.email}</p> : null}
            </div>
            <div>
              <label className="label" htmlFor="cmsg">संदेश</label>
              <textarea
                id="cmsg"
                rows={5}
                className="input resize-none"
                placeholder="अपना संदेश लिखें…"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
              {errors.message ? <p className="mt-1 text-xs text-red-600">{errors.message}</p> : null}
            </div>
            <button type="submit" className="btn-primary w-full">
              <Send className="h-4 w-4" />
              ईमेल ऐप में भेजें
            </button>
            <p className="text-xs text-slate-400">
              यह आपका ईमेल ऐप खोलेगा — संदेश वहाँ से भेजें। वैकल्पिक रूप से support@rozwork.in पर
              सीधे ईमेल करें।
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}
