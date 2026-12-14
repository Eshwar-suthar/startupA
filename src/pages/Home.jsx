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
  MapPin,
} from 'lucide-react'
import { getJobs } from '../services/jobs.js'
import { getWorkers } from '../services/workers.js'
import { getCategories } from '../services/categories.js'
import { getStats } from '../services/stats.js'
import JobCard from '../components/JobCard.jsx'
import WorkerCard from '../components/WorkerCard.jsx'
import CategoryPills from '../components/CategoryPills.jsx'
import { CardGridSkeleton, Shimmer, WorkerGridSkeleton } from '../components/Skeleton.jsx'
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

function WorkerIllustration() {
  return (
    <svg
      viewBox="0 0 420 420"
      className="h-full w-full max-w-[26rem] drop-shadow-xl"
      role="img"
      aria-label="मुस्कुराता हुआ स्थानीय मज़दूर स्मार्टफ़ोन के साथ"
    >
      <circle cx="210" cy="205" r="155" className="fill-orange-100 dark:fill-orange-500/10" />
      <circle cx="315" cy="110" r="62" className="fill-indigo-100 dark:fill-indigo-500/10" />
      <path d="M112 390c4-78 43-120 98-120s94 42 98 120" className="fill-indigo-700" />
      <path d="M168 275c10 30 25 45 42 45s32-15 42-45l-42-18z" className="fill-orange-500" />
      <rect x="190" y="232" width="40" height="38" rx="16" className="fill-[#EAB899]" />
      <circle cx="210" cy="185" r="58" className="fill-[#F7D2B4]" />
      <path d="M151 176c0-44 26-72 59-72s59 28 59 72c-14-20-34-28-59-28s-45 8-59 28z" className="fill-slate-800 dark:fill-slate-700" />
      <path d="M150 146c5-34 28-54 60-54s55 20 60 54" className="fill-roz-orange" />
      <rect x="144" y="140" width="132" height="15" rx="7.5" className="fill-orange-800" />
      <circle cx="190" cy="188" r="4.5" className="fill-slate-800" />
      <circle cx="230" cy="188" r="4.5" className="fill-slate-800" />
      <path d="M192 210c10 10 26 10 36 0" fill="none" stroke="#9A3412" strokeWidth="4" strokeLinecap="round" />
      <path d="M160 290c-26-12-40-34-44-62" fill="none" stroke="#1D4ED8" strokeWidth="24" strokeLinecap="round" />
      <circle cx="114" cy="224" r="13" className="fill-[#F7D2B4]" />
      <path d="M260 288c32-10 49-34 54-64" fill="none" stroke="#1D4ED8" strokeWidth="24" strokeLinecap="round" />
      <circle cx="316" cy="220" r="13" className="fill-[#F7D2B4]" />
      <rect x="296" y="150" width="48" height="84" rx="10" className="fill-slate-900" />
      <rect x="303" y="159" width="34" height="66" rx="6" className="fill-indigo-100" />
      <path d="M310 178h20M310 188h14" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round" />
      <circle cx="320" cy="210" r="5" className="fill-roz-orange" />
    </svg>
  )
}

function FloatingBadge({ icon: Icon, children, className = '', delay = '0ms' }) {
  return (
    <div
      className={`float-badge absolute inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/95 px-3 py-2 text-xs font-bold text-slate-800 shadow-lift dark:border-slate-700 dark:bg-slate-900/90 dark:text-white sm:px-4 sm:text-sm ${className}`}
      style={{ animationDelay: delay }}
    >
      <Icon className="h-4 w-4 shrink-0 text-roz-orange" />
      {children}
    </div>
  )
}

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
    <div className="overflow-x-clip pb-16">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-orange-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-orange-200/40 dark:bg-orange-500/5" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-indigo-200/40 dark:bg-indigo-500/5" />

        <div className="relative container-x py-14 sm:py-16 lg:py-20">
          <div className="grid items-center gap-10 md:grid-cols-2 lg:gap-14">
            <div>
              <div className="reveal text-left">
                <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-roz-orange shadow-sm dark:border-slate-700 dark:bg-slate-900/70 dark:text-orange-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-roz-orange" />
                  भरोसेमंद स्थानीय काम और मज़दूर
                </span>
                <h1 className="mt-5 max-w-2xl text-3xl font-extrabold leading-[1.15] tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
                  काम ढूँढना हो या काम करवाना हो —{' '}
                  <span className="text-roz-orange">RozWork</span> पर सब आसान है।
                </h1>
                <p className="mt-4 max-w-xl text-base text-slate-600 dark:text-slate-300 sm:text-lg">
                  अपने पास के भरोसेमंद मज़दूर खोजें या काम पोस्ट करें — RozWork पर सब कुछ आसान।
                </p>
                <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
                  Your local work & job marketplace. Find trusted workers around you, or
                  post a job and hire in minutes.
                </p>
              </div>

              <div className="reveal mt-8" style={{ '--reveal-delay': '90ms' }}>
                <form
                  className="hero-search flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-lift backdrop-blur dark:border-slate-700 dark:bg-slate-900/80 sm:grid sm:grid-cols-2 lg:grid-cols-4"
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
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="q"
                      type="text"
                      placeholder="क्या काम चाहिए? जैसे मिस्त्री, पेंटिंग…"
                      className="input pl-10"
                    />
                  </div>
                  <select name="category" className="input w-full" defaultValue="">
                    <option value="">सभी कैटेगरी</option>
                    {categories.map((c) => (
                      <option key={c._id || c.name} value={c.name || c.title}>
                        {c.name || c.title}
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      name="location"
                      type="text"
                      placeholder="शहर / जगह"
                      className="input pl-10"
                    />
                  </div>
                  <button type="submit" className="btn-primary shrink-0 sm:col-span-2 lg:col-span-1">
                    काम खोजें
                  </button>
                </form>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                  काम करवाना है?{' '}
                  <Link
                    to={user ? '/jobs/new' : '/login'}
                    className="font-bold text-roz-orange hover:text-orange-800 hover:underline dark:text-orange-400 dark:hover:text-orange-300"
                  >
                    यहाँ अपना काम पोस्ट करें →
                  </Link>
                </p>
              </div>
            </div>

            <div className="reveal-side relative hidden h-[22rem] items-center justify-center md:flex md:h-[24rem] lg:h-[30rem]">
              <WorkerIllustration />
              <FloatingBadge icon={Search} className="left-0 top-[16%]" delay="0ms">
                काम खोजें
              </FloatingBadge>
              <FloatingBadge icon={MessageSquare} className="right-0 top-[44%]" delay="450ms">
                सीधा संपर्क
              </FloatingBadge>
              <FloatingBadge icon={CalendarCheck} className="bottom-[12%] left-[6%]" delay="900ms">
                तुरंत बुकिंग
              </FloatingBadge>
            </div>
          </div>

          {catLoading ? (
            <div className="relative mt-10 flex flex-wrap justify-center gap-2" role="status" aria-label="कैटेगरी लोड हो रही हैं">
              {Array.from({ length: 6 }).map((_, i) => (
                <Shimmer key={i} className="h-10 w-28 [border-radius:9999px]" />
              ))}
            </div>
          ) : catError ? (
            null
          ) : categories.length ? (
            <div className="reveal relative mt-10" style={{ '--reveal-delay': '140ms' }}>
              <CategoryPills categories={categories} />
            </div>
          ) : null}
        </div>
      </section>

      {stats ? (
        <section className="container-x mt-14">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { icon: HardHat, label: 'पंजीकृत मज़दूर', value: stats.workers },
              { icon: Building2, label: 'पंजीकृत नियोक्ता', value: stats.employers },
              { icon: Briefcase, label: 'उपलब्ध काम', value: stats.jobs },
              { icon: CalendarCheck, label: 'बुकिंग्स', value: stats.bookings },
            ].map((s) => (
              <div key={s.label} className="card card-interactive flex items-center gap-4 p-5">
                <span className="icon-tile">
                  <s.icon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">{s.value ?? '—'}</p>
                  <p className="muted truncate">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container-x mt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">अवसर</p>
            <h2 className="section-title mt-1">हाल ही के काम</h2>
          </div>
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
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">समुदाय</p>
            <h2 className="section-title mt-1">हाल के मज़दूर</h2>
          </div>
          <Link to="/workers" className="btn-ghost btn-sm">
            सभी देखें <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-6">
          {workersLoading ? (
            <WorkerGridSkeleton count={4} />
          ) : workersError ? (
            <div className="card">
              <ErrorState message={workersError} onRetry={loadWorkers} />
            </div>
          ) : workers.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {workers.map((w, i) => (
                <WorkerCard key={w._id} worker={w} index={i} />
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
        <p className="eyebrow">क्यों RozWork</p>
        <h2 className="section-title mt-1">भरोसे के साथ, आसानी से</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="card card-interactive p-6">
              <span className="icon-tile">
                <f.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">{f.title}</h3>
              <p className="muted mt-1">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-14">
        <div className="relative overflow-hidden rounded-3xl px-6 py-14 text-center text-white shadow-lift sm:px-12">
          <img
            src="/images/home-cta.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-roz-orange/95 to-orange-600/95" />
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
              <Link to="/jobs" className="btn border border-white/50 bg-white/10 text-white hover:bg-white/20">
                काम ब्राउज़ करें
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
