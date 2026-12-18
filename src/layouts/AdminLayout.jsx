import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  HardHat,
  Building2,
  Briefcase,
  FileText,
  CalendarCheck,
  Coins,
  Tags,
  Settings,
  LogOut,
  Menu,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'

const links = [
  { to: '/admin', icon: LayoutDashboard, label: 'डैशबोर्ड', end: true },
  { to: '/admin/users', icon: Users, label: 'यूज़र' },
  { to: '/admin/users?tab=workers', icon: HardHat, label: 'मज़दूर' },
  { to: '/admin/users?tab=employers', icon: Building2, label: 'नियोक्ता' },
  { to: '/admin/jobs', icon: Briefcase, label: 'काम' },
  { to: '/admin/applications', icon: FileText, label: 'आवेदन' },
  { to: '/admin/bookings', icon: CalendarCheck, label: 'बुकिंग' },
  { to: '/admin/coin-requests', icon: Coins, label: 'सिक्का अनुरोध' },
  { to: '/admin/categories', icon: Tags, label: 'श्रेणियाँ' },
  { to: '/admin/settings', icon: Settings, label: 'सेटिंग्स' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const links = [
    { to: '/admin', icon: LayoutDashboard, label: t('dashboard'), end: true },
    { to: '/admin/users', icon: Users, label: t('users') },
    { to: '/admin/users?tab=workers', icon: HardHat, label: t('workers') },
    { to: '/admin/users?tab=employers', icon: Building2, label: t('employers') },
    { to: '/admin/jobs', icon: Briefcase, label: t('jobs') },
    { to: '/admin/applications', icon: FileText, label: t('applications') },
    { to: '/admin/bookings', icon: CalendarCheck, label: t('bookings') },
    { to: '/admin/coin-requests', icon: Coins, label: t('coinRequests') },
    { to: '/admin/categories', icon: Tags, label: t('categories') },
    { to: '/admin/settings', icon: Settings, label: t('settings') },
  ]

  function handleLogout() {
    logout()
    navigate('/')
  }

  const sidebar = (
    <>
      <div className="flex items-center justify-between px-6 py-6">
        <Logo />
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3" aria-label="एडमिन मेनू">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `nav-link flex items-center gap-3 ${
                isActive
                  ? 'bg-orange-50 text-roz-orange ring-1 ring-inset ring-orange-500/10 dark:bg-orange-950/40 dark:text-orange-300 dark:ring-orange-400/10'
                  : ''
              }`
            }
          >
            <l.icon className="h-5 w-5 shrink-0" />
            <span className="truncate">{l.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
        {user ? (
          <div className="surface mb-2 p-3 text-xs">
            <p className="font-bold text-slate-700 dark:text-slate-200">{user.name}</p>
            <p>एडमिन</p>
          </div>
        ) : null}
        <button
          type="button"
          onClick={handleLogout}
          className="nav-link flex w-full items-center gap-3 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/60"
        >
          <LogOut className="h-5 w-5" />
          लॉग आउट
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white shadow-sm xl:flex dark:border-slate-800 dark:bg-slate-900">
        {sidebar}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl dark:bg-slate-900">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="xl:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <button
            type="button"
            className="icon-btn xl:hidden"
            onClick={() => setOpen(true)}
            aria-label="मेनू खोलें"
          >
            <Menu className="h-6 w-6" />
          </button>
          <h1 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            एडमिन पैनल · <span className="text-sm font-bold normal-case tracking-normal text-slate-900 dark:text-slate-100">{user?.name}</span>
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
