import { Link } from 'react-router-dom'
import { Home, Search, Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-7xl font-extrabold text-roz-orange">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-slate-100">पेज नहीं मिला</h1>
      <p className="mt-2 max-w-md text-slate-500">
        आप जिस पेज की तलाश कर रहे हैं वह मौजूद नहीं है या हटा दिया गया है।
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          <Home className="h-4 w-4" /> होम जाएं
        </Link>
        <Link to="/jobs" className="btn-outline">
          <Search className="h-4 w-4" /> काम खोजें
        </Link>
        <Link to="/workers" className="btn-outline">
          <Compass className="h-4 w-4" /> मज़दूर खोजें
        </Link>
      </div>
    </div>
  )
}
