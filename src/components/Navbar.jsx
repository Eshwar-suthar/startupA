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
  `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
    isActive
      ? 'bg-orange-50 text-roz-orange dark:bg-orange-950'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
  }`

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
          className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {user?.role === 'employer' ? 'मेरे काम' : 'मेरे आवेदन'}
        </Link>
      )}
      <Link to="/notifications" className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" aria-label="सूचनाएं">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-roz-orange px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </Link>
      <Link
        to={user?.role === 'admin' ? '/admin' : '/dashboard'}
        className="btn-secondary"
      >
        <LayoutDashboard className="h-4 w-4" />
        <span className="hidden sm:inline">डैशबोर्ड</span>
      </Link>
      {user?.role === 'admin' ? (
        <Link
          to="/admin"
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Bell className="h-4 w-4" />
          Admin
        </Link>
      ) : (
        <>
          <Link
            to="/coins"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="सिक्के"
          >
            <Coins className="h-5 w-5" />
          </Link>
          <Link
            to="/profile"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="प्रोफ़ाइल"
          >
            <UserCircle className="h-5 w-5" />
          </Link>
        </>
      )}
      <button
        type="button"
        onClick={handleLogout}
        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label="लॉग आउट"
        title="लॉग आउट"
      >
        <LogOut className="h-5 w-5" />
      </button>
    </>
  )

  const guestLinks = (
    <>
      <Link to="/login" className="btn-outline">
        लॉगिन
      </Link>
      <Link to="/register" className="btn-primary">
        जुड़ें
      </Link>
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav className="hidden md:flex items-center gap-1" aria-label="मुख्य मेनू">
          <NavLink to="/" className={navLinkCls} end>
            होम
          </NavLink>
          <NavLink to="/jobs" className={navLinkCls}>
            काम
          </NavLink>
          <NavLink to="/workers" className={navLinkCls}>
            मज़दूर
          </NavLink>
          <NavLink to="/employers" className={navLinkCls}>
            नियोक्ता
          </NavLink>
          <NavLink to="/about" className={navLinkCls}>
            परिचय
          </NavLink>
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <ThemeToggle />
          {user ? authedLinks : guestLinks}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'मेनू बंद करें' : 'मेनू खोलें'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:hidden">
          <nav className="container-x flex flex-col gap-1 py-4" aria-label="मोबाइल मेनू">
            <div className="flex items-center justify-between">
              <ThemeToggle />
              <div />
            </div>
            <NavLink to="/" className={navLinkCls} end onClick={() => setOpen(false)}>
              होम
            </NavLink>
            <NavLink to="/jobs" className={navLinkCls} onClick={() => setOpen(false)}>
              काम
            </NavLink>
            <NavLink to="/workers" className={navLinkCls} onClick={() => setOpen(false)}>
              मज़दूर
            </NavLink>
            <NavLink to="/employers" className={navLinkCls} onClick={() => setOpen(false)}>
              नियोक्ता
            </NavLink>
            <NavLink to="/about" className={navLinkCls} onClick={() => setOpen(false)}>
              परिचय
            </NavLink>
            <div className="my-2 border-t border-slate-200 dark:border-slate-800" />
            {user ? (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  onClick={() => setOpen(false)}
                >
                  डैशबोर्ड
                </Link>
                <Link
                  to="/profile"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  onClick={() => setOpen(false)}
                >
                  प्रोफ़ाइल
                </Link>
                {user.role !== 'admin' ? (
                  <Link
                    to="/coins"
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    onClick={() => setOpen(false)}
                  >
                    सिक्के
                  </Link>
                ) : null}
                <Link
                  to="/notifications"
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  onClick={() => setOpen(false)}
                >
                  सूचनाएं
                  {unreadCount > 0 ? (
                    <span className="rounded-full bg-roz-orange px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  ) : null}
                </Link>
                <Link
                  to="/messages"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  onClick={() => setOpen(false)}
                >
                  संदेश
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                >
                  <LogOut className="h-4 w-4" />
                  लॉग आउट
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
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