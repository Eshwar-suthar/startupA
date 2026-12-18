import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  CalendarCheck,
  MessageSquare,
  Bell,
  UserCircle,
  Settings,
  LogOut,
  Menu,
  Coins,
} from 'lucide-react'
import { useState } from 'react'
import Logo from '../components/Logo.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useNotificationPolling } from '../hooks/useNotificationPolling.js'
import LanguageToggle from '../components/LanguageToggle.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'

function SidebarLink({ to, icon: Icon, label, badge, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `nav-link flex items-center gap-3 ${
          isActive
            ? 'bg-orange-50 text-roz-orange ring-1 ring-inset ring-orange-500/10 dark:bg-orange-950/40 dark:text-orange-300 dark:ring-orange-400/10'
            : ''
        }`
      }
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="truncate">{label}</span>
      {badge?.current > 0 ? (
        <span className="badge badge-accent ml-auto">
          {badge.current > 9 ? '9+' : badge.current}
        </span>
      ) : null}
    </NavLink>
  )
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const role = user?.role
  const unreadCount = useNotificationPolling()

  const workerLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'डैशबोर्ड' },
    { to: '/coins', icon: Coins, label: 'सिक्के' },
    { to: '/my-applications', icon: FileText, label: 'मेरे आवेदन' },
    { to: '/my-bookings', icon: CalendarCheck, label: 'मेरी बुकिंग्स' },
    { to: '/messages', icon: MessageSquare, label: 'संदेश' },
    { to: '/notifications', icon: Bell, label: 'सूचनाएं' },
    { to: '/profile', icon: UserCircle, label: 'प्रोफ़ाइल' },
    { to: '/settings', icon: Settings, label: 'सेटिंग्स' },
  ]

  const employerLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'डैशबोर्ड' },
    { to: '/coins', icon: Coins, label: 'सिक्के' },
    { to: '/my-jobs', icon: Briefcase, label: 'मेरे काम' },
    { to: '/my-applications', icon: FileText, label: 'आवेदन' },
    { to: '/my-bookings', icon: CalendarCheck, label: 'मेरी बुकिंग्स' },
    { to: '/messages', icon: MessageSquare, label: 'संदेश' },
    { to: '/notifications', icon: Bell, label: 'सूचनाएं' },
    { to: '/profile', icon: UserCircle, label: 'प्रोफ़ाइल' },
    { to: '/settings', icon: Settings, label: 'सेटिंग्स' },
  ]

  const links = role === 'employer' ? employerLinks : workerLinks

  function handleLogout() {
    logout()
    navigate('/')
  }

  const sidebar = (
    <>
      <div className="px-6 py-6">
        <Logo />
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="डैशबोर्ड मेनू">
        {links.map((l) => (
          <SidebarLink
            key={l.to}
            to={l.to}
            icon={l.icon}
            label={l.label}
            badge={l.to === '/notifications' ? { current: unreadCount } : null}
            onClick={() => setOpen(false)}
          />
        ))}
      </nav>
      <div className="border-t border-slate-200 p-3 dark:border-slate-800">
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
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white shadow-sm lg:flex dark:border-slate-800 dark:bg-slate-900">
        {sidebar}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl dark:bg-slate-900">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <button
            type="button"
            className="icon-btn lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="मेनू खोलें"
          >
            <Menu className="h-6 w-6" />
          </button>
          <h1 className="hidden text-xs font-semibold uppercase tracking-wide text-slate-500 sm:block dark:text-slate-400">
            {role === 'employer' ? 'नियोक्ता' : 'मज़दूर'} पैनल ·{' '}
            <span className="text-sm font-bold normal-case tracking-normal text-slate-900 dark:text-slate-100">{user?.name}</span>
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