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
  X,
  Coins,
} from 'lucide-react'
import { useState } from 'react'
import Logo from '../components/Logo.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useNotificationPolling } from '../hooks/useNotificationPolling.js'

function SidebarLink({ to, icon: Icon, label, badge, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
          isActive
            ? 'bg-roz-orange text-white'
            : 'text-slate-600 hover:bg-orange-50 hover:text-roz-orange dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-roz-orange'
        }`
      }
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="truncate">{label}</span>
      {badge?.current > 0 ? (
        <span className="ml-auto rounded-full bg-roz-orange px-2 py-0.5 text-[10px] font-bold text-white">
          {badge.current > 9 ? '9+' : badge.current}
        </span>
      ) : null}
    </NavLink>
  )
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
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
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
        >
          <LogOut className="h-5 w-5" />
          लॉग आउट
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
        {sidebar}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl dark:bg-slate-900">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="मेनू खोलें"
          >
            <Menu className="h-6 w-6" />
          </button>
          <h1 className="hidden text-sm font-semibold text-slate-500 dark:text-slate-400 sm:block">
            {role === 'employer' ? 'नियोक्ता' : 'मज़दूर'} पैनल ·{' '}
            <span className="text-slate-800 dark:text-slate-100">{user?.name}</span>
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="मेनू"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}