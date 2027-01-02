import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MapPicker } from '../../components/NearbyMap';
import { TopNavbar } from '../../components/BrandLogo';

export function RegisterRequester() {
  const { registerRequester } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    area: '',
    city: '',
    lat: 18.5204,
    lng: 73.8567,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerRequester(form);
      navigate('/dashboard/requester');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-app bg-white">
      <TopNavbar />

      <div className="mx-auto max-w-2xl px-[max(1rem,env(safe-area-inset-left,0px))] py-10 pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))]">
        <Link
          to="/login/requester"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Requester login
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b5233a]">
            Request Blood
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-bold text-slate-900">
            Create requester account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search blood availability by area and request assistance from verified donors.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-[#961c30]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                className="input-brand w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
              <input
                required
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                className="input-brand w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className="input-brand w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                className="input-brand w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Area</label>
              <input
                required
                value={form.area}
                onChange={(e) => update('area', e.target.value)}
                className="input-brand w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
              <input
                required
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                className="input-brand w-full rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Pin Your Location
              </label>
              <MapPicker
                value={{ lat: form.lat, lng: form.lng }}
                onChange={({ lat, lng }) => setForm((p) => ({ ...p, lat, lng }))}
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#b5233a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#961c30] disabled:opacity-60"
              >
                {submitting ? 'Submitting registration...' : 'Register as requester'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
