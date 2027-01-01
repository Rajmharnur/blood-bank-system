import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FilePlus2,
  Send,
  X,
  Save,
  PackageCheck,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { MapPicker } from '../../components/NearbyMap';
import { StatusBadge, TabBar, UrgencyBadge } from '../../components/RequestBadges';
import { api } from '../../api/client';
import { BLOOD_GROUPS, BLOOD_GROUP_MAP } from '../../lib/constants';
import { downloadCertificatePdf, previewCertificatePdf } from '../../lib/downloadPdf';

export function BloodBankDashboard() {
  const [tab, setTab] = useState('stock');
  const [bank, setBank] = useState(null);
  const [stockDraft, setStockDraft] = useState({});
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);
  const [donors, setDonors] = useState([]);
  const [donorFilter, setDonorFilter] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    address: '',
    area: '',
    city: '',
    lat: 18.5204,
    lng: 73.8567,
  });

  const [donorReqForm, setDonorReqForm] = useState({
    bloodGroup: 'O_NEG',
    units: 1,
    urgency: 'URGENT',
    notes: '',
  });

  const [donationModal, setDonationModal] = useState(null); // donor object
  const [donationForm, setDonationForm] = useState({ units: 1, remarks: '', addToStock: true });

  const [verifyNotes, setVerifyNotes] = useState({});

  function flash(message) {
    setError('');
    setMsg(message);
    setTimeout(() => setMsg(''), 4000);
  }

  async function loadAll() {
    try {
      const [meRes, inRes, sentRes, donorRes] = await Promise.all([
        api.get('/blood-bank/me'),
        api.get('/requests/incoming'),
        api.get('/requests/sent'),
        api.get('/blood-bank/donors', {
          params: donorFilter ? { bloodGroup: donorFilter } : {},
        }),
      ]);
      const b = meRes.data.bloodBank;
      setBank(b);
      setStockDraft(
        Object.fromEntries(b.stock.map((s) => [s.bloodGroup, s.unitsAvailable]))
      );
      setProfileForm({
        name: b.name,
        phone: b.user?.phone || '',
        address: b.address,
        area: b.area,
        city: b.city,
        lat: b.lat,
        lng: b.lng,
      });
      setIncoming(inRes.data.requests);
      setSent(sentRes.data.requests);
      setDonors(donorRes.data.donors);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load blood bank data.');
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donorFilter]);

  async function saveStock(bloodGroup) {
    try {
      await api.patch('/blood-bank/stock', {
        bloodGroup,
        unitsAvailable: Number(stockDraft[bloodGroup] ?? 0),
      });
      flash(`Updated ${BLOOD_GROUP_MAP[bloodGroup]} stock.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update stock.');
    }
  }

  async function respondRequest(id, status) {
    try {
      await api.patch(`/requests/${id}/respond`, { status });
      flash(`Request marked ${status}.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update request.');
    }
  }

  async function verifyDonor(donorId, verificationStatus) {
    try {
      await api.patch(`/blood-bank/donors/${donorId}/verify`, {
        verificationStatus,
        verificationNotes: verifyNotes[donorId] || undefined,
      });
      flash(`Donor marked ${verificationStatus.replace('_', ' ')}.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Verification update failed.');
    }
  }

  async function requestSingleDonor(donor) {
    try {
      await api.post('/requests', {
        targetType: 'DONOR',
        targetUserId: donor.userId,
        bloodGroup: donor.bloodGroup,
        units: 1,
        urgency: 'URGENT',
        area: bank.area,
        city: bank.city,
        notes: `Direct donation request from ${bank.name}.`,
      });
      flash(`Sent donation request directly to ${donor.fullName}.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not request donor.');
    }
  }

  async function submitDonation(e) {
    e.preventDefault();
    try {
      const res = await api.post('/blood-bank/donations', {
        donorId: donationModal.id,
        units: Number(donationForm.units),
        remarks: donationForm.remarks || undefined,
        addToStock: donationForm.addToStock,
      });
      flash(`Donation logged & certificate ${res.data.certificate.certificateCode} issued.`);
      setDonationModal(null);
      setDonationForm({ units: 1, remarks: '', addToStock: true });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to log donation.');
    }
  }

  async function sendDonorBroadcast(e) {
    e.preventDefault();
    try {
      const res = await api.post('/requests', {
        targetType: 'DONOR',
        bloodGroup: donorReqForm.bloodGroup,
        units: Number(donorReqForm.units),
        urgency: donorReqForm.urgency,
        area: bank.area,
        city: bank.city,
        notes: donorReqForm.notes || undefined,
      });
      flash(`Sent donation request to ${res.data.broadcastCount} verified donor(s).`);
      setDonorReqForm({ bloodGroup: 'O_NEG', units: 1, urgency: 'URGENT', notes: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not notify donors.');
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    try {
      await api.patch('/blood-bank/profile', profileForm);
      flash('Blood bank profile and location updated.');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile.');
    }
  }

  const pendingIncomingCount = incoming.filter((r) => r.status === 'PENDING').length;

  return (
    <DashboardLayout
      title={bank?.name || 'Blood Bank Console'}
      subtitle="Manage inventory, handle requests, verify donors, and issue PDF donation certificates."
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
          { id: 'stock', label: 'Blood Stock' },
          { id: 'requests', label: 'Incoming Requests', count: pendingIncomingCount },
          { id: 'donors', label: 'Donors & Testing' },
          { id: 'broadcast', label: 'Request Donors' },
          { id: 'donations', label: 'Certificates Issued' },
          { id: 'profile', label: 'Profile & Location' },
        ]}
      />

      {/* STOCK TAB */}
      {tab === 'stock' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BLOOD_GROUPS.map((bg) => (
            <div key={bg.value} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-red-700">{bg.label}</span>
                <span className="text-xs text-slate-500">Units available</span>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={stockDraft[bg.value] ?? 0}
                  onChange={(e) =>
                    setStockDraft((p) => ({ ...p, [bg.value]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-red-600"
                />
                <button
                  onClick={() => saveStock(bg.value)}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* INCOMING REQUESTS TAB */}
      {tab === 'requests' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Requester</th>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Urgency</th>
                <th className="px-4 py-3">Location / Notes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {incoming.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No incoming requests yet.
                  </td>
                </tr>
              ) : (
                incoming.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{r.requesterName}</p>
                      <p className="text-xs text-slate-500">{r.requesterRole}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-red-700">
                      {BLOOD_GROUP_MAP[r.bloodGroup]} · {r.units} unit(s)
                    </td>
                    <td className="px-4 py-3">
                      <UrgencyBadge urgency={r.urgency} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p>
                        {r.area}, {r.city}
                      </p>
                      {r.notes && <p className="mt-0.5 text-slate-500">{r.notes}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {r.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => respondRequest(r.id, 'ACCEPTED')}
                              className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-700"
                            >
                              <Check className="h-3 w-3" /> Accept
                            </button>
                            <button
                              onClick={() => respondRequest(r.id, 'REJECTED')}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                            >
                              <X className="h-3 w-3" /> Reject
                            </button>
                          </>
                        )}
                        {r.status === 'ACCEPTED' && (
                          <button
                            onClick={() => respondRequest(r.id, 'FULFILLED')}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            <PackageCheck className="h-3 w-3" /> Fulfill &amp; Deduct
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* DONORS & TESTING TAB */}
      {tab === 'donors' && (
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 p-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Registered Donors &amp; Verification Tests
            </h2>
            <select
              value={donorFilter}
              onChange={(e) => setDonorFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
            >
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div className="divide-y divide-slate-100">
            {donors.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No donors match the filter.</p>
            ) : (
              donors.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{d.fullName}</p>
                      <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-bold text-red-700">
                        {BLOOD_GROUP_MAP[d.bloodGroup]}
                      </span>
                      <StatusBadge status={d.verificationStatus} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {d.area}, {d.city} · Phone: {d.user?.phone || '—'} ·{' '}
                      {d.isAvailable ? 'Available' : 'Unavailable'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Email: {d.user?.email || '—'}
                      {d.weightKg ? ` · Weight: ${d.weightKg} kg` : ''}
                      {d.dob ? ` · DOB: ${new Date(d.dob).toLocaleDateString()}` : ''}
                      {d.lastDonationDate
                        ? ` · Last donation: ${new Date(d.lastDonationDate).toLocaleDateString()}`
                        : ''}
                    </p>
                    {d.verificationNotes && (
                      <p className="mt-1 text-xs text-slate-500">Note: {d.verificationNotes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      placeholder="Test notes (optional)"
                      value={verifyNotes[d.id] || ''}
                      onChange={(e) =>
                        setVerifyNotes((p) => ({ ...p, [d.id]: e.target.value }))
                      }
                      className="w-44 rounded-lg border border-slate-300 px-2.5 py-1 text-xs outline-none focus:border-red-600"
                    />
                    <button
                      onClick={() => verifyDonor(d.id, 'TESTED_PASS')}
                      className="rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      Pass
                    </button>
                    <button
                      onClick={() => verifyDonor(d.id, 'TESTED_FAIL')}
                      className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                    >
                      Fail
                    </button>
                    {d.verificationStatus === 'TESTED_PASS' && (
                      <>
                        {d.isAvailable && (
                          <button
                            onClick={() => requestSingleDonor(d)}
                            className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-800"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Request
                          </button>
                        )}
                        <button
                          onClick={() => setDonationModal(d)}
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />
                          Log Donation &amp; Cert
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* REQUEST DONORS BY BLOOD GROUP TAB */}
      {tab === 'broadcast' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={sendDonorBroadcast}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
          >
            <h2 className="text-sm font-semibold text-slate-900">
              Send Request to Verified Donors by Blood Group
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Blood Group</label>
                <select
                  value={donorReqForm.bloodGroup}
                  onChange={(e) =>
                    setDonorReqForm((p) => ({ ...p, bloodGroup: e.target.value }))
                  }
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
                  max={10}
                  value={donorReqForm.units}
                  onChange={(e) =>
                    setDonorReqForm((p) => ({ ...p, units: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Urgency</label>
                <select
                  value={donorReqForm.urgency}
                  onChange={(e) =>
                    setDonorReqForm((p) => ({ ...p, urgency: e.target.value }))
                  }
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
                value={donorReqForm.notes}
                onChange={(e) => setDonorReqForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Donation timing, camp details, or ward urgency..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              <Send className="h-4 w-4" />
              Notify Matching Donors
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Sent Donor Requests</h2>
            <div className="space-y-3">
              {sent.length === 0 ? (
                <p className="text-xs text-slate-500">No donor requests sent yet.</p>
              ) : (
                sent.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {r.targetName} · {BLOOD_GROUP_MAP[r.bloodGroup]}
                      </span>
                      <StatusBadge status={r.status} />
                    </div>
                    {r.targetContact?.phone && (
                      <p className="mt-1 font-medium text-emerald-700">
                        Donor Contact Unlocked: {r.targetContact.phone}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* CERTIFICATES ISSUED TAB */}
      {tab === 'donations' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Certificate Code</th>
                <th className="px-4 py-3">Donor</th>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bank?.donations?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    No donations recorded yet.
                  </td>
                </tr>
              ) : (
                bank?.donations?.map((don) => (
                  <tr key={don.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {don.certificate?.certificateCode || '—'}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {don.donor?.fullName}
                    </td>
                    <td className="px-4 py-3 font-semibold text-red-700">
                      {BLOOD_GROUP_MAP[don.bloodGroup]} ({don.units} u)
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(don.donatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {don.certificate && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => previewCertificatePdf(don.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            onClick={() =>
                              downloadCertificatePdf(don.id, don.certificate.certificateCode)
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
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

      {/* PROFILE & LOCATION TAB */}
      {tab === 'profile' && (
        <form
          onSubmit={saveProfile}
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Bank Name</label>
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
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Pin Blood Bank Location on Map
            </label>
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
              Save Profile &amp; Location
            </button>
          </div>
        </form>
      )}

      {/* LOG DONATION MODAL */}
      {donationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={submitDonation}
            className="scroll-contain max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Log Donation — {donationModal.fullName}
              </h3>
              <button
                type="button"
                onClick={() => setDonationModal(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Blood group: <strong>{BLOOD_GROUP_MAP[donationModal.bloodGroup]}</strong>. A unique
              PDF certificate will be allocated automatically.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Units</label>
              <input
                type="number"
                min={1}
                max={5}
                value={donationForm.units}
                onChange={(e) =>
                  setDonationForm((p) => ({ ...p, units: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Remarks</label>
              <input
                value={donationForm.remarks}
                onChange={(e) =>
                  setDonationForm((p) => ({ ...p, remarks: e.target.value }))
                }
                placeholder="e.g., Voluntary whole blood donation"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={donationForm.addToStock}
                onChange={(e) =>
                  setDonationForm((p) => ({ ...p, addToStock: e.target.checked }))
                }
              />
              Add donated units to blood bank stock
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDonationModal(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Issue Certificate
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
