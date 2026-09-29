import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-auto bg-slate-950 text-slate-300">
      <div className="container-x grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-roz-orange text-white font-extrabold">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M10 20v-6h4v6" />
                <path d="M5 20V10a1 1 0 0 1 .5-.9l6-3.5a1 1 0 0 1 1 0l6 3.5a1 1 0 0 1 .5.9v10" />
                <path d="M3 20h18" />
              </svg>
            </span>
            <span className="text-lg font-extrabold text-white">
              Roz<span className="text-roz-orange">Work</span>
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            काम ढूँढना हो या काम करवाना हो — RozWork पर सब आसान है। लोकल काम और रोज़गार का
            भरोसेमंद मार्केटप्लेस।
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-white">खोजें</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/jobs" className="hover:text-roz-orange">काम खोजें</Link></li>
            <li><Link to="/workers" className="hover:text-roz-orange">मज़दूर खोजें</Link></li>
            <li><Link to="/jobs/new" className="hover:text-roz-orange">काम पोस्ट करें</Link></li>
            <li><Link to="/categories" className="hover:text-roz-orange">कैटेगरीज़</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-white">कंपनी</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-roz-orange">परिचय</Link></li>
            <li><Link to="/contact" className="hover:text-roz-orange">संपर्क करें</Link></li>
            <li><Link to="/help" className="hover:text-roz-orange">मदद</Link></li>
            <li><Link to="/privacy" className="hover:text-roz-orange">गोपनीयता नीति</Link></li>
            <li><Link to="/terms" className="hover:text-roz-orange">शर्तें</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-white">संपर्क</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>हमारा सपोर्ट: 24x7 उपलब्ध</li>
            <li>कॉल / व्हाट्सऐप: 1800-XXX-XXX</li>
            <li>ईमेल: support@rozwork.in</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} RozWork. सर्वाधिकार सुरक्षित।</p>
          <p>Made with <span className="text-roz-orange">♥</span> for भारत</p>
        </div>
      </div>
    </footer>
  )
}