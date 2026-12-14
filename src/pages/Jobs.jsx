import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Filter, X } from 'lucide-react'
import { getJobs } from '../services/jobs.js'
import { getCategories } from '../services/categories.js'
import JobCard from '../components/JobCard.jsx'
import { CardGridSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import Pagination from '../components/Pagination.jsx'

const LOCATIONS = [
  'दिल्ली', 'मुंबई', 'बेंगलुरु', 'हैदराबाद', 'चेन्नई', 'कोलकाता', 'पुणे', 'जयपुर', 'लखनऊ', 'इंदौर',
]

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const location = searchParams.get('location') || ''
  const page = Number(searchParams.get('page')) || 1

  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [totalPages, setTotalPages] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [categories, setCategories] = useState([])
  const [searchText, setSearchText] = useState(search)

  // Keep the text box in sync when the URL changes from outside (chips, clear).
  useEffect(() => {
    setSearchText(search)
  }, [search])

  useEffect(() => {
    getCategories()
      .then((resp) => setCategories(resp?.categories || resp?.data || []))
      .catch(() => setCategories([]))
  }, [])

  function load() {
    setLoading(true)
    setError('')
    getJobs({ search, category, location, page, limit: 12 })
      .then((resp) => {
        setJobs(resp?.jobs || resp?.data || [])
        setTotalPages(Number(resp?.pages || resp?.pagination?.totalPages || resp?.totalPages || 1))
        setTotalItems(Number(resp?.pagination?.total || resp?.totalItems || resp?.total || 0))
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, location, page])

  function updateParams(next) {
    const p = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([k, v]) => {
      if (!v) p.delete(k)
      else p.set(k, v)
    })
    if (next.page !== undefined) p.set('page', next.page || '1')
    setSearchParams(p, { replace: true })
  }

  function clearAll() {
    setSearchParams({}, { replace: true })
  }

  return (
    <div className="container-x py-8 sm:py-10">
      <div className="reveal">
        <p className="eyebrow">काम खोजें</p>
        <h1 className="section-title mt-1">अपने पास का काम पाएं</h1>
        <p className="muted mt-1">
          अपने शहर के आस-पास उपलब्ध स्थानीय काम ढूंढें।
        </p>
      </div>

      <form
        className="card reveal mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
        style={{ '--reveal-delay': '70ms' }}
        onSubmit={(e) => {
          e.preventDefault()
          updateParams({
            search: searchText.trim(),
            category: e.target.elements.category.value,
            location: e.target.elements.location.value,
            page: 1,
          })
        }}
      >
        <input
          name="search"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="कीवर्ड… जैसे मिस्त्री, सफाई"
          className="input flex-1"
        />
        <select name="category" value={category} onChange={(e) => updateParams({ category: e.target.value, page: 1 })} className="input sm:w-44">
          <option value="">सभी कैटेगरी</option>
          {categories.map((c) => (
            <option key={c._id || c.name} value={c.name || c.title}>
              {c.name || c.title}
            </option>
          ))}
        </select>
        <select name="location" value={location} onChange={(e) => updateParams({ location: e.target.value, page: 1 })} className="input sm:w-40">
          <option value="">सभी जगह</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <button type="submit" className="btn-primary">
          <Filter className="h-4 w-4" />
          खोजें
        </button>
      </form>

      {(search || category || location) ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="muted font-semibold">फ़िल्टर:</span>
          {[
            { label: search, onClear: () => updateParams({ search: '', page: 1 }) },
            { label: category, onClear: () => updateParams({ category: '', page: 1 }) },
            { label: location, onClear: () => updateParams({ location: '', page: 1 }) },
          ]
            .filter((f) => f.label)
            .map((f) => (
              <button
                key={f.label}
                type="button"
                onClick={f.onClear}
                className="badge badge-accent gap-1.5 transition-colors hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-roz-accent focus-visible:ring-offset-2 dark:hover:bg-orange-900/50 dark:focus-visible:ring-offset-slate-950"
                aria-label={`${f.label} फ़िल्टर हटाएं`}
              >
                {f.label}
                <X className="h-3 w-3" />
              </button>
            ))}
          <button type="button" onClick={clearAll} className="btn-ghost btn-sm">
            साफ़ करें
          </button>
        </div>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <CardGridSkeleton count={12} />
        ) : error ? (
          <div className="card">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : jobs.length ? (
          <>
            <p className="muted mb-3">{totalItems || jobs.length} काम मिले</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {jobs.map((j) => (
                <JobCard key={j._id} job={j} />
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
              title="कोई काम नहीं मिला"
              text="अपने खोज फ़िल्टर बदलकर दोबारा देखें, या ताज़ा रखें हुए काम के लिए बाद में वापस आएं।"
              actionLabel="फ़िल्टर साफ़ करें"
              onAction={clearAll}
            />
          </div>
        )}
      </div>
    </div>
  )
}
