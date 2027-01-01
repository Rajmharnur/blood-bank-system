import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Check,
  Download,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { MapExplorer, MapPicker } from '../../components/NearbyMap';
import { StatusBadge, TabBar, UrgencyBadge } from '../../components/RequestBadges';
import { api } from '../../api/client';
import { BLOOD_GROUPS, BLOOD_GROUP_MAP } from '../../lib/constants';
import { downloadCertificatePdf, previewCertificatePdf } from '../../lib/downloadPdf';

export function DonorDashboard() {
  const [tab, setTab] = useState('requests');
  const [donor, setDonor] = useState(null);
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [donations, setDonations] = useState([]);
  const [searchResults, setSearchResults] = useState({ bloodBanks: [], donors: [] });
  const [searchGroup, setSearchGroup] = useState('O_POS');
  const [searchArea, setSearchArea] = useState('');
  const [requestUnits, setRequestUnits] = useState(1);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    weightKg: '',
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
      const [meRes, donRes] = await Promise.all([
        api.get('/donor/me'),
        api.get('/donor/donations'),
      ]);
      const d = meRes.data.donor;
      setDonor(d);
      setProfileForm({
        fullName: d.fullName,
        phone: d.user?.phone || '',
        weightKg: d.weightKg ?? '',
        area: d.area,
        city: d.city,
        lat: d.lat ?? 18.5204,
        lng: d.lng ?? 73.8567,
      });
      setDonations(donRes.data.donations);

      if (d.user?.status === 'APPROVED') {
        const [inRes, sentRes] = await Promise.all([
          api.get('/requests/incoming'),
          api.get('/requests/sent'),
        ]);
        setIncoming(inRes.data.requests);
        setSent(sentRes.data.requests);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load donor data.');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function toggleAvailability() {
    try {
      const next = !donor.isAvailable;
      await api.patch('/donor/availability', { isAvailable: next });
      flash(`Availability set to ${next ? 'Available' : 'Unavailable'}.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update availability.');
    }
  }

  async function respond(id, status) {
    try {
      await api.patch(`/requests/${id}/respond`, { status });
      flash(
        status === 'ACCEPTED'
          ? 'Request accepted! Your contact details & location are now shared with the requester.'
          : 'Request declined.'
      );
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to respond.');
    }
  }

  async function runSearch(e) {
    e?.preventDefault();
    try {
      const res = await api.get('/search/blood', {
        params: { bloodGroup: searchGroup, ...(searchArea ? { area: searchArea } : {}) },
      });
      setSearchResults(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Search failed.');
    }
  }

  async function sendRequest(targetType, targetUserId, bloodGroup) {
    try {
      await api.post('/requests', {
        targetType,
        targetUserId,
        bloodGroup,
        units: Math.max(1, Number(requestUnits) || 1),
        urgency: 'URGENT',
        area: donor.area,
        city: donor.city,
        notes: 'Emergency request submitted by donor.',
      });
      flash('Blood request sent!');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send request.');
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    try {
      await api.patch('/donor/profile', {
        ...profileForm,
        weightKg: profileForm.weightKg ? Number(profileForm.weightKg) : null,
      });
      flash('Donor profile updated.');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update profile.');
    }
  }

  const verified = donor?.verificationStatus === 'TESTED_PASS';

  return (
    <DashboardLayout
      title={`Welcome, ${donor?.fullName || 'Donor'}`}
      subtitle="Manage availability, accept donation requests, download PDF certificates, or request blood."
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

      {donor && (!verified ? (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Profile Test &amp; Verification Required</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Account: <strong>{donor.user?.status || '—'}</strong> · Verification:{' '}
              <strong>{donor.verificationStatus || 'UNVERIFIED'}</strong>. Please visit a nearby
              blood bank on the map to complete your screening test and unlock accepting requests.
            </p>
          </div>
        </div>
      ) : (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <span className="inline-flex items-center gap-2">
            <BadgeCheck className="h-5 w-5 text-emerald-600" />
            Verified donor ({BLOOD_GROUP_MAP[donor.bloodGroup]}) — cleared by{' '}
            {donor.verifiedByBank?.name || 'blood bank'}.
          </span>
          <button
            onClick={toggleAvailability}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              donor.isAvailable
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50'
            }`}
          >
            {donor.isAvailable ? 'Status: Available (Toggle Off)' : 'Status: Unavailable (Toggle On)'}
          </button>
        </div>
      ))}

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          {
            id: 'requests',
            label: 'Donation Requests',
            count: incoming.filter((r) => r.status === 'PENDING').length,
          },
          { id: 'history', label: 'History & Certificates' },
          { id: 'need', label: 'Request Blood' },
          { id: 'map', label: 'Nearby Map' },
          { id: 'profile', label: 'Profile' },
        ]}
      />

      {tab === 'requests' && (
        <div className="space-y-3">
          {incoming.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No donation requests right now.
            </div>
          ) : (
            incoming.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {r.requesterName} ({r.requesterRole})
                    </span>
                    <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-bold text-red-700">
                      {BLOOD_GROUP_MAP[r.bloodGroup]} · {r.units} u
                    </span>
                    <UrgencyBadge urgency={r.urgency} />
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Area: {r.area}, {r.city} {r.notes ? `· ${r.notes}` : ''}
                  </p>
                  {r.status === 'ACCEPTED' && r.requesterContact && (
                    <div className="mt-2 flex flex-wrap gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      {r.requesterContact.phone && (
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Phone className="h-3.5 w-3.5" /> {r.requesterContact.phone}
                        </span>
                      )}
                      {r.requesterContact.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" /> {r.requesterContact.email}
                        </span>
                      )}
                      {r.requesterContact.lat && r.requesterContact.lng && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${r.requesterContact.lat}&mlon=${r.requesterContact.lng}#map=16/${r.requesterContact.lat}/${r.requesterContact.lng}`}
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
                  )}
                </div>

                {r.status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => respond(r.id, 'ACCEPTED')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" /> Accept &amp; Share Details
                    </button>
                    <button
                      onClick={() => respond(r.id, 'REJECTED')}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                    >
                      <X className="h-3.5 w-3.5" /> Decline
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Blood Bank</th>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Certificate ID</th>
                <th className="px-4 py-3 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {donations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    No donations recorded yet.
                  </td>
                </tr>
              ) : (
                donations.map((don) => (
                  <tr key={don.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {don.bloodBank?.name}
                    </td>
                    <td className="px-4 py-3 font-semibold text-red-700">
                      {BLOOD_GROUP_MAP[don.bloodGroup]} ({don.units} u)
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(don.donatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {don.certificate?.certificateCode || 'Pending'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {don.certificate && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => previewCertificatePdf(don.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                          <button
                            onClick={() =>
                              downloadCertificatePdf(don.id, don.certificate.certificateCode)
                            }
                            className="inline-flex items-center gap-1 rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                          >
                            <Download className="h-3.5 w-3.5" /> Download PDF
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'need' && (
        <div className="space-y-6">
          <form
            onSubmit={runSearch}
            className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Blood Group</label>
              <select
                value={searchGroup}
                onChange={(e) => setSearchGroup(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
                value={requestUnits}
                onChange={(e) => setRequestUnits(e.target.value)}
                className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="min-w-[180px] flex-1">
              <label className="mb-1 block text-xs font-medium text-slate-700">Area / City</label>
              <input
                value={searchArea}
                onChange={(e) => setSearchArea(e.target.value)}
                placeholder="e.g., Pune"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              <Search className="h-4 w-4" /> Find Blood
            </button>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Blood Banks</h3>
              {searchResults.bloodBanks.length === 0 ? (
                <p className="text-xs text-slate-500">Search to see matching blood banks.</p>
              ) : (
                <div className="space-y-2">
                  {searchResults.bloodBanks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{b.name}</p>
                        <p className="text-slate-600">
                          {b.area}, {b.city}
                        </p>
                      </div>
                      <button
                        onClick={() => sendRequest('BLOOD_BANK', b.userId, searchGroup)}
                        className="rounded-md bg-red-700 px-2.5 py-1 font-semibold text-white hover:bg-red-800"
                      >
                        Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Other Verified Donors</h3>
              {searchResults.donors.length === 0 ? (
                <p className="text-xs text-slate-500">Search to see available verified donors.</p>
              ) : (
                <div className="space-y-2">
                  {searchResults.donors.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {d.fullName} · {BLOOD_GROUP_MAP[d.bloodGroup]}
                        </p>
                        <p className="text-slate-600">
                          {d.area}, {d.city} (contact hidden until accepted)
                        </p>
                      </div>
                      <button
                        onClick={() => sendRequest('DONOR', d.userId, d.bloodGroup)}
                        className="rounded-md bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-slate-800"
                      >
                        Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {sent.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Your Sent Blood Requests</h3>
              <div className="space-y-2">
                {sent.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {r.targetName} · {BLOOD_GROUP_MAP[r.bloodGroup]}
                      </span>
                      {r.contactShared && r.targetContact && (
                        <div className="mt-1 flex flex-wrap gap-3 text-emerald-700">
                          {r.targetContact.phone && (
                            <span className="font-medium">Phone: {r.targetContact.phone}</span>
                          )}
                          {r.targetContact.email && <span>{r.targetContact.email}</span>}
                          {r.targetContact.lat && r.targetContact.lng && (
                            <a
                              href={`https://www.openstreetmap.org/?mlat=${r.targetContact.lat}&mlon=${r.targetContact.lng}#map=16/${r.targetContact.lat}/${r.targetContact.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-sky-700 underline"
                            >
                              Open on Map
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'map' && <MapExplorer type="all" height="420px" />}

      {tab === 'profile' && (
        <form
          onSubmit={saveProfile}
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
            <input
              required
              value={profileForm.fullName}
              onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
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
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Weight (kg)</label>
            <input
              type="number"
              value={profileForm.weightKg}
              onChange={(e) => setProfileForm((p) => ({ ...p, weightKg: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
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
              Save Profile
            </button>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
}
