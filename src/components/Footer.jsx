import { Link } from 'react-router-dom'

const exploreLinks = [
  { to: '/jobs', label: 'काम खोजें' },
  { to: '/workers', label: 'मज़दूर खोजें' },
  { to: '/jobs/new', label: 'काम पोस्ट करें' },
  { to: '/jobs', label: 'कैटेगरीज़' },
]

const companyLinks = [
  { to: '/about', label: 'परिचय' },
  { to: '/contact', label: 'संपर्क करें' },
  { to: '/help', label: 'मदद' },
  { to: '/privacy', label: 'गोपनीयता नीति' },
  { to: '/terms', label: 'शर्तें' },
]

export default function Footer() {
  return (
    <footer className="mt-auto bg-navy-950 text-slate-300">
      <div className="container-x grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-roz-orange font-extrabold text-white shadow-sm">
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
            <span className="text-xl font-extrabold tracking-tight text-white">
              Roz<span className="text-orange-400">Work</span>
            </span>
          </div>
          <p className="muted mt-4 max-w-xs leading-relaxed text-slate-400">
            काम ढूँढना हो या काम करवाना हो — RozWork पर सब आसान है। लोकल काम और रोज़गार का
            भरोसेमंद मार्केटप्लेस।
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white">खोजें</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {exploreLinks.map((link) => (
              <li key={link.label}>
                <Link to={link.to} className="text-slate-400 transition-colors hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white">कंपनी</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {companyLinks.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="text-slate-400 transition-colors hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white">संपर्क</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
            <li>हमारा सपोर्ट: 24x7 उपलब्ध</li>
            <li>कॉल / व्हाट्सऐप: 1800-XXX-XXX</li>
            <li>ईमेल: support@rozwork.in</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} RozWork. सर्वाधिकार सुरक्षित।</p>
          <p>Made with <span className="text-orange-400">♥</span> for भारत</p>
        </div>
      </div>
    </footer>
  )
}
