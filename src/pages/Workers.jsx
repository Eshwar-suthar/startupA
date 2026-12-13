import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getWorkers } from '../services/workers.js'
import WorkerCard from '../components/WorkerCard.jsx'
import { CardGridSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Pagination from '../components/Pagination.jsx'

const SKILLS = [
  'इलेक्ट्रीशियन', 'प्लंबिंग', 'पेंटिंग', 'सफाई', 'मिस्त्री', 'बढ़ई',
  'ड्राइविंग', 'बागवानी', 'रसोइया', 'नर्सिंग', 'ट्यूशन', 'ईवेंट हेल्प',
  'पैकिंग', 'लोडिंग', 'करियर', 'होम डिलीवरी',
]

export default function Workers() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const skill = searchParams.get('skill') || ''
  const page = Number(searchParams.get('page')) || 1

  const [workers, setWorkers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)

  function load() {
    setLoading(true)
    setError('')
    getWorkers({ search, skill, page, limit: 12 })
      .then((resp) => {
        setWorkers(resp?.workers || resp?.users || resp?.data || [])
        setTotalPages(Number(resp?.pages || resp?.pagination?.totalPages || resp?.totalPages || 1))
        setTotalItems(Number(resp?.pagination?.total || resp?.totalItems || resp?.total || 0))
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, skill, page])

  function updateParams(next) {
    const p = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([k, v]) => {
      if (!v) p.delete(k)
      else p.set(k, v)
    })
    setSearchParams(p, { replace: true })
  }

  return (
    <div className="container-x py-8 sm:py-10">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-3xl">मज़दूर खोजें</h1>
      <p className="mt-1 text-sm text-slate-500">
        अपने काम के लिए भरोसेमंद और अनुभवी मज़दूर ढूंढें।
      </p>

      <form
        className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault()
          updateParams({
            search: e.target.elements.search.value,
            skill: e.target.elements.skill.value,
            page: 1,
          })
        }}
      >
        <input
          name="search"
          defaultValue={search}
          placeholder="नाम या शहर खोजें…"
          className="input flex-1"
        />
        <select name="skill" defaultValue={skill} className="input sm:w-48">
          <option value="">सभी कौशल</option>
          {SKILLS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button type="submit" className="btn-primary">खोजें</button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="text-xs text-slate-400">लोकप्रिय कौशल:</span>
        {SKILLS.slice(0, 8).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => updateParams({ skill: skill === s ? '' : s, page: 1 })}
            className={`badge border transition-colors ${
              skill === s
                ? 'border-roz-orange bg-roz-orange text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-roz-orange hover:text-roz-orange'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading ? (
          <CardGridSkeleton count={12} />
        ) : error ? (
          <div className="card">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : workers.length ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {workers.map((w) => (
                <WorkerCard key={w._id} worker={w} />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              onChange={(p) => updateParams({ page: p })}
            />
          </>
        ) : (
          <div className="card">
            <EmptyState
              title="कोई मज़दूर नहीं मिला"
              text="अपने खोज विकल्प बदलकर दोबारा देखें।"
              actionLabel="फ़िल्टर साफ़ करें"
              onAction={() => setSearchParams({}, { replace: true })}
            />
          </div>
        )}
      </div>
    </div>
  )
}
