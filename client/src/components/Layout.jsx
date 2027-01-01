import { Link, useNavigate } from 'react-router-dom';
import { Droplets, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../lib/constants';
import { NotificationBell } from './NotificationBell';

export function DashboardLayout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const roleMeta = user ? ROLES[user.role] : null;

  const displayName =
    user?.donorProfile?.fullName ||
    user?.requesterProfile?.fullName ||
    user?.hospitalProfile?.name ||
    user?.bloodBankProfile?.name ||
    (user?.role === 'ADMIN' ? 'System Administrator' : user?.email);

  function handleLogout() {
    const loginPath = roleMeta?.path || '/';
    logout();
    navigate(loginPath);
  }

  return (
    <div className="min-h-app bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-[max(1rem,env(safe-area-inset-left,0px))] sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-700 text-white">
                <Droplets className="h-4 w-4" />
              </span>
              <span>LifeLink</span>
            </Link>
            {roleMeta && (
              <span
                className={`truncate rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${roleMeta.badge}`}
              >
                {roleMeta.label} Portal
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {user && <NotificationBell />}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{displayName}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 sm:px-3"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-[max(1rem,env(safe-area-inset-left,0px))] pt-6 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
