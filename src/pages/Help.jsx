import { ChevronDown, Search, ShieldCheck, Home, CalendarClock } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const faqs = [
  {
    q: 'RozWork पर काम कैसे खोजूं?',
    a: 'होम पेज पर सर्च बॉक्स में अपना शहर और काम का प्रकार डालें, या /jobs पेज पर जाकर फ़िल्टर लगाएं। पोस्ट किए गए काम पर "आवेदन करें" दबाएं।',
  },
  {
    q: 'काम पोस्ट करने में कितना खर्च आता है?',
    a: 'फिलहाल काम पोस्ट करना मुफ़्त है। आगे चलकर कुछ प्रीमियम सुविधाओं के लिए शुल्क लग सकता है।',
  },
  {
    q: 'पैसे कैसे मिलते हैं?',
    a: 'काम पूरा होने और सत्यापित होने के बाद पैसा आपकी वॉलेट में आता है, जिसे आप बैंक में निकाल सकते हैं।',
  },
  {
    q: 'क्या मोबाइल नंबर सत्यापन अनिवार्य है?',
    a: 'हाँ, भरोसेमंद माहौल के लिए मोबाइल नंबर अनिवार्य है। यह सभी की सुरक्षा के लिए है।',
  },
  {
    q: 'काम में समस्या हो तो क्या करूं?',
    a: 'पहले मज़दूर और नियोक्ता के बीच बात करें। अगर समस्या ना सुलझे तो /help पेज के ज़रिए रिपोर्ट करें या सपोर्ट से संपर्क करें।',
  },
]

export default function Help() {
  const [openFaq, setOpenFaq] = useState(0)

  return (
    <div className="container-x py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">मदद केंद्र</h1>
      <p className="mt-2 text-slate-600">अक्सर पूछे जाने वाले सवाल और सुरक्षा दिशा-निर्देश।</p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="card divide-y divide-slate-100">
            {faqs.map((f, i) => (
              <div key={i}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{f.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      openFaq === i ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === i ? (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{f.a}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
              <ShieldCheck className="h-4 w-4 text-roz-orange" /> सुरक्षा टिप्स
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>• भुगतान हमेशा RozWork वॉलेट के ज़रिए करें, बाहर नहीं।</li>
              <li>• काम शुरू करने से पहले विवरण व चेकलिस्ट तय करें।</li>
              <li>• अजनबी लिंक या ओटीपी कभी साझा न करें।</li>
              <li>• काम पूरा होने के बाद ही "पूर्ण हुआ" दबाएं।</li>
            </ul>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
              <CalendarClock className="h-4 w-4 text-roz-blue" /> समस्या सुलझाएं
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              किसी काम, बुकिंग या भुगतान में समस्या? सपोर्ट से संपर्क करें या रिपोर्ट दर्ज करें।
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link to="/contact" className="btn-outline">संपर्क करें</Link>
              <Link to="/profile" className="btn-primary">रिपोर्ट दर्ज करें</Link>
            </div>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
              <Search className="h-4 w-4 text-roz-orange" /> जल्दी खोजें
            </h2>
            <p className="mt-2 text-sm text-slate-600">काम और मज़दूर खोजने के लिए सीधे जाएं।</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/jobs" className="btn-outline">काम</Link>
              <Link to="/workers" className="btn-outline">मज़दूर</Link>
            </div>
          </div>
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
              <Home className="h-4 w-4 text-roz-blue" /> काम शुरू करें
            </h2>
            <p className="mt-2 text-sm text-slate-600">पंजीकरण पर 50 RozCoins मुफ्त मिलते हैं।</p>
            <Link to="/register" className="btn-outline mt-4">अभी जुड़ें</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
