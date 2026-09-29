import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  HardHat,
  Building2,
  Briefcase,
  FileText,
  CalendarCheck,
  CreditCard,
  IndianRupee,
  Coins,
  MapPin,
  Flag,
  Tags,
  Bell,
  Settings,
  LogOut,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getWallet } from '../services/wallet.js'

const links = [
  { to: '/admin', icon: LayoutDashboard, label: 'डैशबोर्ड', end: true },
  { to: '/admin/rozcoins', icon: Coins, label: 'RozCoins' },
  { to: '/admin/coin-requests', icon: Coins, label: 'सिक्का अनुरोध' },
  { to: '/admin/users', icon: Users, label: 'यूज़र' },
  { to: '/admin/users?tab=workers', icon: HardHat, label: 'मज़दूर' },
  { to: '/admin/users?tab=employers', icon: Building2, label: 'नियोक्ता' },
  { to: '/admin/locations', icon: MapPin, label: 'लोकेशन' },
  { to: '/admin/jobs', icon: Briefcase, label: 'काम' },
  { to: '/admin/applications', icon: FileText, label: 'आवेदन' },
  { to: '/admin/bookings', icon: CalendarCheck, label: 'बुकिंग्स' },
  { to: '/admin/payments', icon: CreditCard, label: 'भुगतान' },
  { to: '/admin/revenue', icon: IndianRupee, label: 'रेवेन्यू' },
  { to: '/admin/reports', icon: Flag, label: 'रिपोर्ट्स' },
  { to: '/admin/categories', icon: Tags, label: 'कैटेगरीज़' },
  { to: '/admin/notifications', icon: Bell, label: 'सूचनाएं' },
  { to: '/admin/settings', icon: Settings, label: 'सेटिंग्स' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [coins, setCoins] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    getWallet()
      .then((r) => {
        const w = r?.wallet || r?.data || r
        setCoins(w?.balance != null ? Number(w.balance) : null)
      })
      .catch(() => {})
  }, [])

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
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-roz-orange text-white'
                  : 'text-slate-600 hover:bg-orange-50 hover:text-roz-orange dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-roz-orange'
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
          <div className="mb-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <p className="font-bold text-slate-700 dark:text-slate-200">{user.name}</p>
            <p>एडमिन</p>
          </div>
        ) : null}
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
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white xl:flex dark:border-slate-800 dark:bg-slate-900">
        {sidebar}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl dark:bg-slate-900">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="xl:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 xl:hidden"
            onClick={() => setOpen(true)}
            aria-label="मेनू खोलें"
          >
            <LayoutDashboard className="h-6 w-6" />
          </button>
          <h1 className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            एडमिन पैनल · <span className="text-slate-800 dark:text-slate-100">{user?.name}</span>
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400"
              title="आपका RozCoins बैलेंस"
            >
              <Coins className="h-4 w-4" />
              {coins ?? '—'}
            </div>
            <ThemeToggle />
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}