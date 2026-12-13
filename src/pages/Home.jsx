import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  FilePlus2,
  Medal,
  Users,
  MessageSquare,
  ArrowRight,
  HardHat,
  Building2,
  Briefcase,
  CalendarCheck,
} from 'lucide-react'
import { getJobs } from '../services/jobs.js'
import { getWorkers } from '../services/workers.js'
import { getCategories } from '../services/categories.js'
import { getStats } from '../services/stats.js'
import JobCard from '../components/JobCard.jsx'
import WorkerCard from '../components/WorkerCard.jsx'
import CategoryPills from '../components/CategoryPills.jsx'
import { CardGridSkeleton, RowSkeleton } from '../components/Skeleton.jsx'
import ErrorState from '../components/ErrorState.jsx'
import EmptyState from '../components/EmptyState.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const features = [
  {
    icon: Users,
    title: 'हर क्षेत्र के मज़दूर',
    text: 'पेंटर, इलेक्ट्रीशियन, मिस्त्री, सफाई कर्मचारी, ड्राइवर — अनेक कौशल के लोग एक जगह।',
  },
  {
    icon: MessageSquare,
    title: 'सीधी बातचीत',
    text: 'नीलाम/मोलभाव के झंझट के बिना नियोक्ता और मज़दूर सीधे जुड़ें।',
  },
  {
    icon: Medal,
    title: 'रेटिंग और भरोसा',
    text: 'पूरे किए गए काम की रेटिंग और समीक्षाओं से भरोसेमंद लोगों को चुनें।',
  },
]

export default function Home() {
  const { user } = useAuth()
  const [categories, setCategories] = useState([])
  const [catLoading, setCatLoading] = useState(true)
  const [catError, setCatError] = useState('')

  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')

  const [workers, setWorkers] = useState([])
  const [workersLoading, setWorkersLoading] = useState(true)
  const [workersError, setWorkersError] = useState('')

  const [stats, setStats] = useState(null)

  function loadStats() {
    getStats()
      .then((resp) => setStats(resp?.stats || resp?.data || resp || null))
      .catch(() => setStats(null))
  }

  function loadCategories() {
    setCatLoading(true)
    setCatError('')
    getCategories()
      .then((resp) => setCategories(resp?.categories || resp?.data || []))
      .catch((e) => setCatError(e.message))
      .finally(() => setCatLoading(false))
  }

  function loadJobs() {
    setJobsLoading(true)
    setJobsError('')
    getJobs({ limit: 6 })
      .then((resp) => setJobs(resp?.jobs || resp?.data || resp || []))
      .catch((e) => setJobsError(e.message))
      .finally(() => setJobsLoading(false))
  }

  function loadWorkers() {
    setWorkersLoading(true)
    setWorkersError('')
    getWorkers({ limit: 6 })
      .then((resp) => setWorkers(resp?.workers || resp?.users || resp?.data || []))
      .catch((e) => setWorkersError(e.message))
      .finally(() => setWorkersLoading(false))
  }

  useEffect(() => {
    loadCategories()
    loadJobs()
    loadWorkers()
    loadStats()
  }, [])

  return (
    <div className="overflow-x-clip">
      <section className="relative isolate overflow-hidden bg-navy-950">
        <img
          src="/images/home-hero-trades.jpg"
          alt=""
          aria-hidden="true"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/90 via-navy-900/80 to-navy-950/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_0%,_rgba(11,17,32,0.6)_78%)]" />
        <div className="relative container-x py-16 text-center sm:py-24 lg:py-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-orange-200 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-roz-orange" />
            भरोसेमंद स्थानीय काम और मज़दूर
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
            काम ढूँढना हो या काम करवाना हो —{' '}
            <span className="text-roz-orange">RozWork</span> पर सब आसान है।
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-200 sm:text-lg">
            Your local work & job marketplace. Find trusted workers around you, or
            post a job and hire in minutes.
          </p>

          <div className="mx-auto mt-8 max-w-3xl">
            <form
              className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/95 p-3 shadow-2xl shadow-black/30 backdrop-blur sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault()
                const kw = e.target.elements.q.value
                const cat = e.target.elements.category.value
                const loc = e.target.elements.location.value
                const p = new URLSearchParams()
                if (kw) p.set('search', kw)
                if (cat) p.set('category', cat)
                if (loc) p.set('location', loc)
                window.location.href = `/jobs?${p.toString()}`
              }}
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  name="q"
                  type="text"
                  placeholder="क्या काम चाहिए? जैसे मिस्त्री, पेंटिंग…"
                  className="input pl-10"
                />
              </div>
              <select name="category" className="input sm:w-40" defaultValue="">
                <option value="">सभी कैटेगरी</option>
                {categories.map((c) => (
                  <option key={c._id || c.name} value={c.name || c.title}>
                    {c.name || c.title}
                  </option>
                ))}
              </select>
              <input
                name="location"
                type="text"
                placeholder="शहर / जगह"
                className="input sm:w-36"
              />
              <button type="submit" className="btn-primary shrink-0 shadow-lg shadow-orange-500/25">
                काम खोजें
              </button>
            </form>
            <p className="mt-4 text-sm text-slate-200">
              काम करवाना है?{' '}
              <Link
                to={user ? '/jobs/new' : '/login'}
                className="font-bold text-orange-300 hover:text-orange-200 hover:underline"
              >
                यहाँ अपना काम पोस्ट करें →
              </Link>
            </p>
          </div>
        </div>
      </section>

      {catLoading ? (
        <div className="container-x mt-10 flex flex-wrap justify-center gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-10 w-28 animate-pulse rounded-full bg-slate-200" />
          ))}
        </div>
      ) : catError ? (
        false
      ) : categories.length ? (
        <div className="container-x mt-10">
          <CategoryPills categories={categories} />
        </div>
      ) : null}

      {stats ? (
        <section className="container-x mt-12">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { icon: HardHat, label: 'पंजीकृत मज़दूर', value: stats.workers },
              { icon: Building2, label: 'पंजीकृत नियोक्ता', value: stats.employers },
              { icon: Briefcase, label: 'उपलब्ध काम', value: stats.jobs },
              { icon: CalendarCheck, label: 'बुकिंग्स', value: stats.bookings },
            ].map((s) => (
              <div key={s.label} className="card flex items-center gap-4 p-5">
                <div className="rounded-xl bg-orange-50 p-3 text-roz-orange">
                  <s.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">{s.value ?? '—'}</p>
                  <p className="text-sm text-slate-500">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container-x mt-14">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">हाल ही के काम</h2>
          <Link to="/jobs" className="btn-ghost btn-sm">
            सभी देखें <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-6">
          {jobsLoading ? (
            <CardGridSkeleton count={6} />
          ) : jobsError ? (
            <div className="card">
              <ErrorState message={jobsError} onRetry={loadJobs} />
            </div>
          ) : jobs.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {jobs.map((j) => (
                <JobCard key={j._id} job={j} />
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState
                title="अभी कोई काम नहीं"
                text="जल्द ही नए काम आएंगे। अपना काम पोस्ट करने के लिए नीचे दिए बटन पर क्लिक करें।"
                actionLabel="काम पोस्ट करें"
                actionTo={user ? '/jobs/new' : '/login'}
              />
            </div>
          )}
        </div>
      </section>

      <section className="container-x mt-14">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">हाल के मज़दूर</h2>
          <Link to="/workers" className="btn-ghost btn-sm">
            सभी देखें <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-6">
          {workersLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="card p-6">
                  <RowSkeleton count={1} />
                </div>
              ))}
            </div>
          ) : workersError ? (
            <div className="card">
              <ErrorState message={workersError} onRetry={loadWorkers} />
            </div>
          ) : workers.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {workers.map((w) => (
                <WorkerCard key={w._id} worker={w} />
              ))}
            </div>
          ) : (
            <div className="card">
              <EmptyState title="अभी कोई मज़दूर नहीं" text="जल्द ही मज़दूर जुड़ेंगे।" />
            </div>
          )}
        </div>
      </section>

      <section className="container-x mt-14">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card p-6">
              <div className="w-fit rounded-xl bg-orange-50 p-3 text-roz-orange">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-14">
        <div className="relative overflow-hidden rounded-2xl px-6 py-12 text-center text-white sm:px-12">
          <img
            src="/images/home-cta.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-roz-orange/90 to-orange-500/90" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              आज ही अपना रोज़गार शुरू करें
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-orange-50">
              चाहे आप काम ढूंढ रहे हों या मज़दूर खोज रहे हों — RozWork पर जुड़ना मुफ़्त है।
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/register" className="btn bg-white text-roz-orange hover:bg-orange-50">
                <FilePlus2 className="h-4 w-4" />
                निःशुल्क जुड़ें
              </Link>
              <Link to="/jobs" className="btn border border-white/40 bg-transparent text-white hover:bg-white/10">
                काम ब्राउज़ करें
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
