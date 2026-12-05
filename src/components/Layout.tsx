import { BookOpen, CalendarDays, Sun, User, X } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useApp } from '../state/useApp'

const TABS = [
  { to: '/', label: 'Today', icon: Sun, end: true },
  { to: '/week', label: 'Week', icon: CalendarDays },
  { to: '/recipes', label: 'Recipes', icon: BookOpen },
  { to: '/profile', label: 'Profile', icon: User },
]

/** Main app frame: content + bottom navigation, sized for phones and centred on larger screens. */
export function Layout() {
  const { syncError, dismissSyncError } = useApp()
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <main className="flex-1 px-4 pt-6 pb-28">
        {syncError && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">
            <p className="flex-1">{syncError}</p>
            <button aria-label="Dismiss" onClick={dismissSyncError} className="-m-1 rounded-full p-1 hover:bg-rose-100">
              <X size={16} />
            </button>
          </div>
        )}
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto flex max-w-md">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${isActive ? 'text-brand-600' : 'text-slate-500'}`
                }
              >
                <Icon size={22} strokeWidth={2} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

/** Frame for full-screen flows without the tab bar (login, onboarding, add food). */
export function BareLayout() {
  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pt-6 pb-10">
      <Outlet />
    </div>
  )
}
