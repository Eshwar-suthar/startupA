import { useEffect, useState } from 'react'
import { MapPin, Home, Users } from 'lucide-react'
import { getLocations } from '../../services/admin.js'
import { RowSkeleton } from '../../components/Skeleton.jsx'
import ErrorState from '../../components/ErrorState.jsx'
import EmptyState from '../../components/EmptyState.jsx'

export default function AdminLocations() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function load() {
    setLoading(true)
    setError('')
    getLocations()
      .then((resp) => setData(resp?.data || resp))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  if (loading) return <RowSkeleton count={8} />
  if (error)
    return (
      <div className="card">
        <ErrorState message={error} onRetry={load} />
      </div>
    )

  const locations = data?.locations || []
  const workerCities = data?.workerCities || data?.stats?.workerCities || {}
  const total = data?.stats?.totalJobLocations ?? locations.length

  const maxJobs = Math.max(...locations.map((l) => l.jobCount ?? l.count ?? 0), 1)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">लोकेशन</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-roz-blue dark:bg-blue-950"><MapPin className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">काम के शहर</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{total}</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-2.5 text-roz-orange dark:bg-orange-950"><Home className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">सक्रिय काम</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {locations.reduce((s, l) => s + (l.jobCount ?? l.count ?? 0), 0)}
              </p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950"><Users className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">मज़दूर शहर</p>
              <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">{Object.keys(workerCities || {}).length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <MapPin className="h-5 w-5 text-roz-orange" /> काम की लोकेशन
          </h2>
          {locations.length ? (
            <div className="mt-4 space-y-3">
              {locations
                .slice()
                .sort((a, b) => (b.jobCount ?? b.count ?? 0) - (a.jobCount ?? a.count ?? 0))
                .map((l) => {
                  const count = l.jobCount ?? l.count ?? 0
                  return (
                    <div key={l.name || l.city}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{l.name || l.city}</span>
                        <span className="text-xs font-bold text-slate-400">{count} काम</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-2.5 rounded-full bg-gradient-to-r from-roz-orange to-roz-blue"
                          style={{ width: `${Math.max((count / maxJobs) * 100, 6)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState icon={MapPin} title="कोई लोकेशन नहीं" text="अभी कोई स्वीकृत काम उपलब्ध नहीं।" />
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Users className="h-5 w-5 text-roz-blue" /> मज़दूरों की लोकेशन
          </h2>
          {Object.keys(workerCities || {}).length ? (
            <div className="mt-4 space-y-3">
              {Object.entries(workerCities)
                .sort((a, b) => b[1] - a[1])
                .map(([city, count]) => (
                  <div key={city}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">{city}</span>
                      <span className="text-xs font-bold text-slate-400">{count} मज़दूर</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-2.5 rounded-full bg-gradient-to-r from-sky-500 to-emerald-500"
                        style={{ width: `${Math.max((count / Math.max(...Object.values(workerCities), 1)) * 100, 6)}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState icon={Users} title="कोई मज़दूर नहीं" text="अभी कोई मज़दूर पंजीकृत नहीं।" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}