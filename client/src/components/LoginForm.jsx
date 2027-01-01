import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Droplets, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../lib/constants';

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
      setError(err.response?.data?.error || 'Unable to sign in. Check API server connection.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo() {
    setEmail(role.demoEmail);
    setPassword(role.demoPass);
  }

  return (
    <div className="min-h-app flex flex-col justify-center bg-slate-50 px-[max(1rem,env(safe-area-inset-left,0px))] py-[max(2.5rem,env(safe-area-inset-top,0px))]">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          All login portals
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-700 text-white">
              <Droplets className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">{role.label} Login</h1>
              <p className="text-xs text-slate-500">LifeLink Blood Bank Network</p>
            </div>
          </div>

          <p className="mb-6 text-sm text-slate-600">{role.description}</p>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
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
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 pr-10 text-sm text-slate-900 outline-none transition focus:border-red-600 focus:ring-2 focus:ring-red-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : `Sign in as ${role.label}`}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
            <button
              type="button"
              onClick={fillDemo}
              className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-900"
            >
              Fill demo credentials
            </button>

            {role.registerPath ? (
              <Link
                to={role.registerPath}
                className="font-medium text-red-700 hover:text-red-800"
              >
                New {role.label.toLowerCase()}? Register
              </Link>
            ) : (
              <span className="text-slate-400">Admin-managed account</span>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
          {Object.values(ROLES)
            .filter((r) => r.key !== roleKey)
            .map((r) => (
              <Link
                key={r.key}
                to={r.path}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                {r.label}
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
