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
import { useWalletBalance } from '../hooks/useWalletBalance.js'
import LanguageToggle from './LanguageToggle.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'

const navLinkCls = ({ isActive }) =>
  `nav-link ${
    isActive
      ? 'bg-orange-50 text-roz-orange ring-1 ring-inset ring-orange-500/10 dark:bg-orange-950/40 dark:text-orange-300 dark:ring-orange-400/10'
      : ''
  }`

const mobileLinks = [
  { to: '/', label: 'à¤¹à¥‹à¤®', end: true },
  { to: '/jobs', label: 'à¤•à¤¾à¤®' },
  { to: '/workers', label: 'à¤®à¤œà¤¼à¤¦à¥‚à¤°' },
  { to: '/employers', label: 'à¤¨à¤¿à¤¯à¥‹à¤•à¥à¤¤à¤¾' },
  { to: '/about', label: 'à¤ªà¤°à¤¿à¤šà¤¯' },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const unreadCount = useNotificationPolling({ enabled: Boolean(user) })
  const { balance: coinBalance } = useWalletBalance(Boolean(user) && user?.role !== 'admin', user?._id)

  const mobileLinks = [
    { to: '/', label: t('home'), end: true },
    { to: '/jobs', label: t('jobs') },
    { to: '/workers', label: t('workers') },
    { to: '/employers', label: t('employers') },
    { to: '/about', label: t('about') },
  ]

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
          {user?.role === 'employer' ? 'à¤®à¥‡à¤°à¥‡ à¤•à¤¾à¤®' : 'à¤®à¥‡à¤°à¥‡ à¤†à¤µà¥‡à¤¦à¤¨'}
        </Link>
      )}
      <Link to="/notifications" className="icon-btn relative" aria-label="à¤¸à¥‚à¤šà¤¨à¤¾à¤à¤‚">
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
        <span className="hidden sm:inline">à¤¡à¥ˆà¤¶à¤¬à¥‹à¤°à¥à¤¡</span>
      </Link>
      {user?.role === 'admin' ? (
        <Link to="/admin" className="nav-link hidden items-center gap-1.5 lg:flex">
          <Bell className="h-4 w-4" />
          Admin
        </Link>
      ) : (
        <>
          <Link
            to="/coins"
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-sm font-semibold text-roz-orange transition hover:bg-orange-100 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300 dark:hover:bg-orange-950/70"
            aria-label={t('coins')}
            title={t('yourCoinBalance')}
          >
            <Coins className="h-4 w-4" />
            <span className="tabular-nums">{coinBalance ?? '?'}</span>
          </Link>
          <Link to="/profile" className="icon-btn" aria-label="Profile">
            <UserCircle className="h-5 w-5" />
          </Link>
        </>
      )}
      <button
        type="button"
        onClick={handleLogout}
        className="icon-btn text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/60"
        aria-label="à¤²à¥‰à¤— à¤†à¤‰à¤Ÿ"
        title="à¤²à¥‰à¤— à¤†à¤‰à¤Ÿ"
      >
        <LogOut className="h-5 w-5" />
      </button>
    </>
  )

  const guestLinks = (
    <>
      <Link to="/login" className="btn-outline btn-sm">
        à¤²à¥‰à¤—à¤¿à¤¨
      </Link>
      <Link to="/register" className="btn-primary btn-sm">
        à¤œà¥à¤¡à¤¼à¥‡à¤‚
      </Link>
    </>
  )

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="container-x flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="à¤®à¥à¤–à¥à¤¯ à¤®à¥‡à¤¨à¥‚">
          {mobileLinks.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkCls} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <LanguageToggle />
          <ThemeToggle />
          {user ? authedLinks : guestLinks}
        </div>

        <button
          type="button"
          className="icon-btn md:hidden"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'à¤®à¥‡à¤¨à¥‚ à¤¬à¤‚à¤¦ à¤•à¤°à¥‡à¤‚' : 'à¤®à¥‡à¤¨à¥‚ à¤–à¥‹à¤²à¥‡à¤‚'}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-950 md:hidden">
          <nav className="container-x flex flex-col gap-1 py-4" aria-label="à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤®à¥‡à¤¨à¥‚">
            <div className="mb-2 flex items-center justify-between">
              <span className="eyebrow">à¤®à¥‡à¤¨à¥‚</span>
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
                  à¤¡à¥ˆà¤¶à¤¬à¥‹à¤°à¥à¤¡
                </Link>
                <Link
                  to="/profile"
                  className="nav-link"
                  onClick={() => setOpen(false)}
                >
                  à¤ªà¥à¤°à¥‹à¤«à¤¼à¤¾à¤‡à¤²
                </Link>
                {user.role !== 'admin' ? (
                  <Link
                    to="/coins"
                    className="nav-link flex items-center justify-between"
                    onClick={() => setOpen(false)}
                  >
                    <span className="flex items-center gap-2"><Coins className="h-4 w-4" /> Coins</span>
                    <span className="font-bold tabular-nums text-roz-orange dark:text-orange-300">{coinBalance ?? '?'}</span>
                  </Link>
                ) : null}
                <Link
                  to="/notifications"
                  className="nav-link flex items-center justify-between"
                  onClick={() => setOpen(false)}
                >
                  à¤¸à¥‚à¤šà¤¨à¤¾à¤à¤‚
                  {unreadCount > 0 ? (
                    <span className="badge badge-accent">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  ) : null}
                </Link>
                <Link
                  to="/messages"
                  className="nav-link"
                  onClick={() => setOpen(false)}
                >
                  à¤¸à¤‚à¤¦à¥‡à¤¶
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nav-link flex items-center gap-2 text-left text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/60"
                >
                  <LogOut className="h-4 w-4" />
                  à¤²à¥‰à¤— à¤†à¤‰à¤Ÿ
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-outline" onClick={() => setOpen(false)}>
                  à¤²à¥‰à¤—à¤¿à¤¨
                </Link>
                <Link to="/register" className="btn-primary" onClick={() => setOpen(false)}>
                  à¤œà¥à¤¡à¤¼à¥‡à¤‚
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  )
}

