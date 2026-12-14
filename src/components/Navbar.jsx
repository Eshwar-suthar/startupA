import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Menu,
  X,
  LayoutDashboard,
  Bell,
  UserCircle,
  LogOut,
  Coins,
} from 'lucide-react'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useNotificationPolling } from '../hooks/useNotificationPolling.js'

const navLinkCls = ({ isActive }) =>
  `nav-link ${
    isActive
      ? 'bg-orange-50 text-roz-orange ring-1 ring-inset ring-orange-500/10 dark:bg-orange-950/40 dark:text-orange-300 dark:ring-orange-400/10'
      : ''
  }`

const mobileLinks = [
  { to: '/', label: 'होम', end: true },
  { to: '/jobs', label: 'काम' },
  { to: '/workers', label: 'मज़दूर' },
  { to: '/employers', label: 'नियोक्ता' },
  { to: '/about', label: 'परिचय' },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const unreadCount = useNotificationPolling({ enabled: Boolean(user) })

  function handleLogout() {
    logout()
    setOpen(false)
    navigate('/')
  }

  const authedLinks = (
    <>
      {user?.role !== 'admin' && (
        <Link
          to={user?.role === 'employer' ? '/my-jobs' : '/my-applications'}
          className="nav-link hidden lg:inline-flex"
        >
          {user?.role === 'employer' ? 'मेरे काम' : 'मेरे आवेदन'}
        </Link>
      )}
      <Link to="/notifications" className="icon-btn relative" aria-label="सूचनाएं">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-roz-orange px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </Link>
      <Link
        to={user?.role === 'admin' ? '/admin' : '/dashboard'}
        className="btn-secondary btn-sm"
      >
        <LayoutDashboard className="h-4 w-4" />
        <span className="hidden sm:inline">डैशबोर्ड</span>
      </Link>
      {user?.role === 'admin' ? (
        <Link to="/admin" className="nav-link hidden items-center gap-1.5 lg:flex">
          <Bell className="h-4 w-4" />
          Admin
        </Link>
      ) : (
        <>
          <Link to="/coins" className="icon-btn" aria-label="सिक्के">
            <Coins className="h-5 w-5" />
          </Link>
          <Link to="/profile" className="icon-btn" aria-label="प्रोफ़ाइल">
            <UserCircle className="h-5 w-5" />
          </Link>
        </>
      )}
      <button
        type="button"
        onClick={handleLogout}
        className="icon-btn text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/60"
        aria-label="लॉग आउट"
        title="लॉग आउट"
      >
        <LogOut className="h-5 w-5" />
      </button>
    </>
  )

  const guestLinks = (
    <>
      <Link to="/login" className="btn-outline btn-sm">
        लॉगिन
      </Link>
      <Link to="/register" className="btn-primary btn-sm">
        जुड़ें
      </Link>
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="मुख्य मेनू">
          {mobileLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkCls} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {user ? authedLinks : guestLinks}
        </div>

        <button
          type="button"
          className="icon-btn md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'मेनू बंद करें' : 'मेनू खोलें'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950 md:hidden">
          <nav className="container-x flex flex-col gap-1 py-4" aria-label="मोबाइल मेनू">
            <div className="mb-2 flex items-center justify-between">
              <span className="eyebrow">मेनू</span>
              <ThemeToggle />
            </div>
            {mobileLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={navLinkCls}
                end={link.end}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
            <div className="my-2 border-t border-slate-200/80 dark:border-slate-800" />
            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className="nav-link"
                  onClick={() => setOpen(false)}
                >
                  डैशबोर्ड
                </Link>
                <Link
                  to="/profile"
                  className="nav-link"
                  onClick={() => setOpen(false)}
                >
                  प्रोफ़ाइल
                </Link>
                {user.role !== 'admin' ? (
                  <Link
                    to="/coins"
                    className="nav-link"
                    onClick={() => setOpen(false)}
                  >
                    सिक्के
                  </Link>
                ) : null}
                <Link
                  to="/notifications"
                  className="nav-link flex items-center justify-between"
                  onClick={() => setOpen(false)}
                >
                  सूचनाएं
                  {unreadCount > 0 ? (
                    <span className="badge badge-accent">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  ) : null}
                </Link>
                <Link
                  to="/messages"
                  className="nav-link"
                  onClick={() => setOpen(false)}
                >
                  संदेश
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nav-link flex items-center gap-2 text-left text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/60"
                >
                  <LogOut className="h-4 w-4" />
                  लॉग आउट
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-outline" onClick={() => setOpen(false)}>
                  लॉगिन
                </Link>
                <Link to="/register" className="btn-primary" onClick={() => setOpen(false)}>
                  जुड़ें
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  )
}
