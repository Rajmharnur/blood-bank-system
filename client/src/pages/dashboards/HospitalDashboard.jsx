import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { MapExplorer, MapPicker } from '../../components/NearbyMap';
import { StatusBadge, TabBar, UrgencyBadge } from '../../components/RequestBadges';
import { api } from '../../api/client';
import { BLOOD_GROUPS, BLOOD_GROUP_MAP } from '../../lib/constants';

export function HospitalDashboard() {
  const [tab, setTab] = useState('banks');
  const [hospital, setHospital] = useState(null);
  const [banks, setBanks] = useState([]);
  const [sent, setSent] = useState([]);
  const [filterGroup, setFilterGroup] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [reqForm, setReqForm] = useState({
    targetUserId: '',
    bloodGroup: 'O_NEG',
    units: 2,
    urgency: 'URGENT',
    notes: '',
  });

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    address: '',
    area: '',
    city: '',
    lat: 18.5204,
    lng: 73.8567,
  });

  function flash(m) {
    setError('');
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  }

  async function loadAll() {
    try {
      const [meRes, searchRes, sentRes] = await Promise.all([
        api.get('/hospital/me'),
        api.get('/search/blood', { params: filterGroup ? { bloodGroup: filterGroup } : {} }),
        api.get('/requests/sent'),
      ]);
      const h = meRes.data.hospital;
      setHospital(h);
      setProfileForm({
        name: h.name,
        phone: h.user?.phone || '',
        address: h.address,
        area: h.area,
        city: h.city,
        lat: h.lat,
        lng: h.lng,
      });
      setBanks(searchRes.data.bloodBanks);
      setSent(sentRes.data.requests);
      if (!reqForm.targetUserId && searchRes.data.bloodBanks.length > 0) {
        setReqForm((p) => ({ ...p, targetUserId: searchRes.data.bloodBanks[0].userId }));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load hospital data.');
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterGroup]);

  async function submitRequest(e) {
    e.preventDefault();
    try {
      await api.post('/requests', {
        targetType: 'BLOOD_BANK',
        targetUserId: reqForm.targetUserId,
        bloodGroup: reqForm.bloodGroup,
        units: Number(reqForm.units),
        urgency: reqForm.urgency,
        area: hospital.area,
        city: hospital.city,
        notes: reqForm.notes || undefined,
      });
      flash('Blood request submitted to blood bank.');
      setReqForm((p) => ({ ...p, notes: '' }));
      setTab('track');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit blood request.');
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

  async function saveProfile(e) {
    e.preventDefault();
    try {
      await api.patch('/hospital/profile', profileForm);
      flash('Hospital profile updated.');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update profile.');
    }
  }

  return (
    <DashboardLayout
      title={hospital?.name || 'Hospital Portal'}
      subtitle="View available blood groups, request stock from blood banks, track status, and inspect nearby centers."
    >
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
          { id: 'banks', label: 'Available Stock & Map' },
          { id: 'request', label: 'Request Blood' },
          { id: 'track', label: 'Track Requests', count: sent.filter((r) => r.status === 'PENDING').length },
          { id: 'profile', label: 'Profile & Location' },
        ]}
      />

      {tab === 'banks' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Nearby Blood Banks &amp; Available Blood Groups
            </h2>
            <select
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="">All blood groups</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <MapExplorer type="blood_bank" height="340px" />

          <div className="grid gap-4 md:grid-cols-2">
            {banks.map((b) => (
              <div key={b.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{b.name}</h3>
                    <p className="text-xs text-slate-500">
                      {b.address}, {b.area}, {b.city}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">Tel: {b.phone || '—'}</p>
                  </div>
                  <button
                    onClick={() => {
                      setReqForm((p) => ({
                        ...p,
                        targetUserId: b.userId,
                        bloodGroup: filterGroup || p.bloodGroup,
                      }));
                      setTab('request');
                    }}
                    className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    Request
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {b.stock?.map((s) => (
                    <span
                      key={s.bloodGroup}
                      className="rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700"
                    >
                      {BLOOD_GROUP_MAP[s.bloodGroup]}: {s.unitsAvailable}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'request' && (
        <form
          onSubmit={submitRequest}
          className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-base font-semibold text-slate-900">Request Blood from Blood Bank</h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Blood Bank</label>
            <select
              required
              value={reqForm.targetUserId}
              onChange={(e) => setReqForm((p) => ({ ...p, targetUserId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {banks.map((b) => (
                <option key={b.userId} value={b.userId}>
                  {b.name} ({b.area}, {b.city})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Blood Group</label>
              <select
                value={reqForm.bloodGroup}
                onChange={(e) => setReqForm((p) => ({ ...p, bloodGroup: e.target.value }))}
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
                value={reqForm.units}
                onChange={(e) => setReqForm((p) => ({ ...p, units: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Urgency</label>
              <select
                value={reqForm.urgency}
                onChange={(e) => setReqForm((p) => ({ ...p, urgency: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
            <textarea
              rows={3}
              value={reqForm.notes}
              onChange={(e) => setReqForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Ward, surgery, or patient requirement notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            <Send className="h-4 w-4" /> Submit Request
          </button>
        </form>
      )}

      {tab === 'track' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Blood Bank</th>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Urgency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No blood requests submitted yet.
                  </td>
                </tr>
              ) : (
                sent.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{r.targetName}</td>
                    <td className="px-4 py-3 font-semibold text-red-700">
                      {BLOOD_GROUP_MAP[r.bloodGroup]} · {r.units} u
                    </td>
                    <td className="px-4 py-3">
                      <UrgencyBadge urgency={r.urgency} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {['PENDING', 'ACCEPTED'].includes(r.status) && (
                        <button
                          onClick={() => cancelRequest(r.id)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={saveProfile}
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Hospital Name</label>
            <input
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
            <input
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
            <input
              required
              value={profileForm.address}
              onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Area</label>
            <input
              required
              value={profileForm.area}
              onChange={(e) => setProfileForm((p) => ({ ...p, area: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
            <input
              required
              value={profileForm.city}
              onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <MapPicker
              value={{ lat: profileForm.lat, lng: profileForm.lng }}
              onChange={({ lat, lng }) => setProfileForm((p) => ({ ...p, lat, lng }))}
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              Save Hospital Profile
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
