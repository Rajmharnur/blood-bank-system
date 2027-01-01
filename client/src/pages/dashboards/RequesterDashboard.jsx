import { useEffect, useState } from 'react';
import { ExternalLink, Lock, Mail, MapPin, Phone, Search, ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { MapExplorer } from '../../components/NearbyMap';
import { StatusBadge, TabBar, UrgencyBadge } from '../../components/RequestBadges';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { BLOOD_GROUPS, BLOOD_GROUP_MAP } from '../../lib/constants';

export function RequesterDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('search');
  const [bloodGroup, setBloodGroup] = useState('O_POS');
  const [area, setArea] = useState('');
  const [units, setUnits] = useState(1);
  const [urgency, setUrgency] = useState('URGENT');
  const [notes, setNotes] = useState('');
  const [results, setResults] = useState({ bloodBanks: [], donors: [] });
  const [sent, setSent] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const isApproved = user?.status === 'APPROVED';

  function flash(m) {
    setError('');
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  }

  async function runSearch(e) {
    e?.preventDefault();
    try {
      const res = await api.get('/search/blood', {
        params: { bloodGroup, ...(area ? { area } : {}) },
      });
      setResults(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Search failed.');
    }
  }

  async function loadAll() {
    try {
      if (isApproved) {
        const sentRes = await api.get('/requests/sent');
        setSent(sentRes.data.requests);
      }
      await runSearch();
    } catch {
      // handled gracefully
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendRequest(targetType, targetUserId, group) {
    try {
      await api.post('/requests', {
        targetType,
        targetUserId,
        bloodGroup: group,
        units: Math.max(1, Number(units) || 1),
        urgency,
        area: area || user?.requesterProfile?.area || 'Pune',
        city: user?.requesterProfile?.city || 'Pune',
        notes: notes || undefined,
      });
      flash(
        targetType === 'DONOR'
          ? 'Request sent to donor. Contact details & location unlock once accepted.'
          : 'Blood request sent to blood bank.'
      );
      setNotes('');
      setTab('track');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send request.');
    }
  }

  async function cancelRequest(id) {
    try {
      await api.patch(`/requests/${id}/respond`, { status: 'CANCELLED' });
      flash('Request cancelled.');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel request.');
    }
  }

  return (
    <DashboardLayout
      title={`Welcome, ${user?.requesterProfile?.fullName || 'Requester'}`}
      subtitle="Search blood by group & area, request donors safely, and track live status."
    >
      {!isApproved && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Your account status is <strong>{user?.status}</strong>. Once approved by Admin, you can
            submit blood requests to banks and donors.
          </span>
        </div>
      )}

      {msg && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'search', label: 'Search & Request Blood' },
          { id: 'track', label: 'Track Requests', count: sent.length },
          { id: 'map', label: 'Nearby Hospitals & Banks' },
        ]}
      />

      {tab === 'search' && (
        <div className="space-y-6">
          <form
            onSubmit={runSearch}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-5"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {BLOOD_GROUPS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Units</label>
              <input
                type="number"
                min={1}
                max={20}
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Area / City</label>
              <input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g., Shivajinagar, Pune"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                <Search className="h-4 w-4" /> Search
              </button>
            </div>
            <div className="sm:col-span-5">
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note attached when you click Request (e.g., hospital ward or patient info)..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-red-600 focus:bg-white"
              />
            </div>
          </form>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">
                Matching Blood Banks ({results.bloodBanks.length})
              </h3>
              {results.bloodBanks.length === 0 ? (
                <p className="text-xs text-slate-500">No blood banks currently have this stock.</p>
              ) : (
                <div className="space-y-3">
                  {results.bloodBanks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{b.name}</p>
                        <p className="text-xs text-slate-600">
                          {b.address}, {b.city}
                        </p>
                        <p className="mt-1 text-xs font-medium text-red-700">
                          {b.stock.map((s) => `${BLOOD_GROUP_MAP[s.bloodGroup]}: ${s.unitsAvailable}`).join(' · ')}
                        </p>
                      </div>
                      <button
                        disabled={!isApproved}
                        onClick={() => sendRequest('BLOOD_BANK', b.userId, bloodGroup)}
                        className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                      >
                        Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-1 text-sm font-semibold text-slate-900">
                Available Verified Donors ({results.donors.length})
              </h3>
              <p className="mb-3 flex items-center gap-1 text-[11px] text-slate-500">
                <Lock className="h-3 w-3" /> Contact info &amp; exact pin are hidden until the
                donor accepts.
              </p>
              {results.donors.length === 0 ? (
                <p className="text-xs text-slate-500">No verified donors available in this area.</p>
              ) : (
                <div className="space-y-3">
                  {results.donors.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {d.fullName}{' '}
                          <span className="ml-1 rounded bg-red-50 px-1.5 py-0.5 text-xs font-bold text-red-700">
                            {BLOOD_GROUP_MAP[d.bloodGroup]}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {d.area}, {d.city}
                        </p>
                      </div>
                      <button
                        disabled={!isApproved}
                        onClick={() => sendRequest('DONOR', d.userId, d.bloodGroup)}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        Send Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'track' && (
        <div className="space-y-3">
          {sent.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No requests generated yet.
            </div>
          ) : (
            sent.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {r.targetName} ({r.targetType.replace('_', ' ')})
                    </span>
                    <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-bold text-red-700">
                      {BLOOD_GROUP_MAP[r.bloodGroup]} · {r.units} u
                    </span>
                    <UrgencyBadge urgency={r.urgency} />
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Area: {r.area}, {r.city} · Created {new Date(r.createdAt).toLocaleString()}
                  </p>

                  {r.targetContact ? (
                    <div className="mt-2.5 flex flex-wrap gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Phone className="h-3.5 w-3.5" /> {r.targetContact.phone || '—'}
                      </span>
                      {r.targetContact.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" /> {r.targetContact.email}
                        </span>
                      )}
                      {r.targetContact.lat && r.targetContact.lng && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${r.targetContact.lat}&mlon=${r.targetContact.lng}#map=16/${r.targetContact.lat}/${r.targetContact.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-sky-700 underline"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          Open on Map
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Lock className="h-3 w-3" /> Donor contact &amp; coordinates stay locked until
                      accepted.
                    </p>
                  )}
                </div>

                {['PENDING', 'ACCEPTED'].includes(r.status) && (
                  <button
                    onClick={() => cancelRequest(r.id)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'map' && <MapExplorer type="all" height="420px" />}
    </DashboardLayout>
  );
}
