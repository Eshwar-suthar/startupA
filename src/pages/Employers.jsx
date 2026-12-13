import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Briefcase, Building2, ArrowRight } from 'lucide-react'
import { getEmployers } from '../services/workers.js'
import { FullPageSpinner } from '../components/Spinner.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function Employers() {
  const [employers, setEmployers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    getEmployers()
      .then((resp) => setEmployers(resp?.employers || resp?.data || resp || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="container-x py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-3xl">
        नियोक्ता खोजें
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-500">
        नियोक्ता चुनें और उनके उपलब्ध काम देखकर आवेदन करें।
      </p>

      {loading ? (
        <div className="mt-6"><FullPageSpinner /></div>
      ) : error ? (
        <div className="mt-6"><ErrorState message={error} onRetry={load} /></div>
      ) : employers.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Building2}
            title="कोई नियोक्ता नहीं"
            text="अभी तक कोई नियोक्ता पंजीकृत नहीं हुआ है।"
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {employers.map((e) => (
            <div key={e._id} className="card p-5">
              <div className="flex items-center gap-3">
                {e.avatar ? (
                  <img
                    src={e.avatar}
                    alt={e.name}
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-orange-100 dark:ring-orange-950"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-roz-orange to-roz-blue text-xl font-extrabold text-white">
                    {(e.name || '?').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900 dark:text-slate-100">{e.name}</p>
                  {e.companyName ? (
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <Building2 className="h-3 w-3" /> {e.companyName}
                    </p>
                  ) : null}
                  {e.location ? (
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3 w-3" /> {e.location}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  <Briefcase className="h-4 w-4 text-roz-orange" />
                  {e.jobs} काम उपलब्ध
                </span>
                <Link to={`/employers/${e._id}`} className="btn-primary btn-sm">
                  प्रोफ़ाइल देखें
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
