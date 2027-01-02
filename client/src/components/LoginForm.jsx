import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../lib/constants';
import { BrandLogo, TopNavbar } from './BrandLogo';

export function LoginForm({ roleKey }) {
  const role = ROLES[roleKey];
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password, expectedRole: roleKey });
      navigate(role.dashboard);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo() {
    setEmail(role.demoEmail);
    setPassword(role.demoPass);
  }

  return (
    <div className="min-h-app flex flex-col bg-white">
      <TopNavbar />

      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-12">
        {/* Left crimson editorial hero panel matching reference */}
        <aside className="relative flex flex-col justify-between bg-[#b5233a] px-7 py-8 text-white sm:px-12 sm:py-10 lg:col-span-5 lg:min-h-[calc(100dvh-4rem)] lg:px-12 lg:py-12">
          <div>
            <BrandLogo variant="inverse" />
          </div>

          <div className="mt-10 lg:mt-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-100/90">
              One Donation
            </p>
            <h2 className="font-display mt-3 text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">
              Can save up to
              <br />
              <em className="font-semibold italic">three lives.</em>
            </h2>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-rose-100/85 sm:text-sm">
              Bloodconnect — Online blood donation management system uniting donors, blood banks,
              hospitals, and requesters.
            </p>
          </div>
        </aside>

        {/* Right pure-white sign-in form panel */}
        <main className="flex flex-1 items-center justify-center px-[max(1.25rem,env(safe-area-inset-left,0px))] py-10 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] sm:px-10 lg:col-span-7">
          <div className="w-full max-w-[440px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b5233a]">
              Welcome Back · {role.label} Portal
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-[38px] sm:leading-tight">
              Sign in to your account
            </h1>

            {error && (
              <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#961c30]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-medium text-slate-700 sm:text-sm"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={role.demoEmail}
                  className="input-brand w-full rounded-lg px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-slate-700 sm:text-sm"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="input-brand w-full rounded-lg px-4 py-3 pr-11 text-sm text-slate-900 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#b5233a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#961c30] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span>
                New here?{' '}
                <Link
                  to={role.registerPath || '/register/donor'}
                  className="font-semibold text-[#b5233a] hover:underline"
                >
                  {roleKey === 'REQUESTER' ? 'Register as requester' : 'Become a donor'}
                </Link>
              </span>
              <span className="text-slate-300">·</span>
              <button
                type="button"
                onClick={fillDemo}
                className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-900"
              >
                Fill demo credentials
              </button>
            </div>

            {/* Clean role portal switcher */}
            <div className="mt-8 border-t border-slate-100 pt-5">
              <p className="mb-2.5 text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Switch portal
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {Object.values(ROLES).map((r) => (
                  <Link
                    key={r.key}
                    to={r.path}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      r.key === roleKey
                        ? 'bg-[#b5233a] text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:text-[#b5233a]'
                    }`}
                  >
                    {r.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
