import { useEffect, useState } from 'react';
import {
  Check,
  X,
  Users,
  Droplets,
  Clock,
  Activity,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { api } from '../../api/client';
import { BLOOD_GROUP_MAP } from '../../lib/constants';
import { MapPicker } from '../../components/NearbyMap';

const STATUS_BADGE = {
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  REJECTED: 'bg-red-50 text-red-700 ring-red-200',
};

export function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [bankStock, setBankStock] = useState([]);
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');
  const [modalType, setModalType] = useState(null); // 'HOSPITAL' | 'BLOOD_BANK' | null
  const [creating, setCreating] = useState(false);

  const [orgForm, setOrgForm] = useState({
    name: '',
    code: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    area: '',
    city: 'Pune',
    lat: 18.5204,
    lng: 73.8567,
  });

  async function loadData(role = filterRole, status = filterStatus, search = searchQuery) {
    try {
      setError('');
      const params = {};
      if (role) params.role = role;
      if (status) params.status = status;
      if (search.trim()) params.search = search.trim();

      const [ovRes, usersRes, reqRes, stockRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users', { params }),
        api.get('/admin/requests'),
        api.get('/admin/stock'),
      ]);
      setOverview(ovRes.data);
      setUsers(usersRes.data.users);
      setRequests(reqRes.data.requests);
      setBankStock(stockRes.data.bloodBanks);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load admin data.');
    }
  }

  useEffect(() => {
    loadData(filterRole, filterStatus, searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterRole, filterStatus]);

  async function handleDeleteUser(u) {
    if (!window.confirm(`Delete account "${u.email}" (${u.role})? This cannot be undone.`)) {
      return;
    }
    try {
      await api.delete(`/admin/users/${u.id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user.');
    }
  }

  async function handleStatusChange(userId, status) {
    try {
      await api.patch(`/admin/users/${userId}/status`, { status });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status.');
    }
  }

  async function handleCreateOrg(e) {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      if (modalType === 'HOSPITAL') {
        await api.post('/admin/hospitals', {
          name: orgForm.name,
          registrationNo: orgForm.code,
          email: orgForm.email,
          password: orgForm.password,
          phone: orgForm.phone,
          address: orgForm.address,
          area: orgForm.area,
          city: orgForm.city,
          lat: orgForm.lat,
          lng: orgForm.lng,
        });
      } else {
        await api.post('/admin/blood-banks', {
          name: orgForm.name,
          licenseNo: orgForm.code,
          email: orgForm.email,
          password: orgForm.password,
          phone: orgForm.phone,
          address: orgForm.address,
          area: orgForm.area,
          city: orgForm.city,
          lat: orgForm.lat,
          lng: orgForm.lng,
        });
      }
      setModalType(null);
      setOrgForm({
        name: '',
        code: '',
        email: '',
        password: '',
        phone: '',
        address: '',
        area: '',
        city: 'Pune',
        lat: 18.5204,
        lng: 73.8567,
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create account.');
    } finally {
      setCreating(false);
    }
  }

  function displayName(u) {
    return (
      u.hospitalProfile?.name ||
      u.bloodBankProfile?.name ||
      u.donorProfile?.fullName ||
      u.requesterProfile?.fullName ||
      (u.role === 'ADMIN' ? 'System Administrator' : '—')
    );
  }

  return (
    <DashboardLayout
      title="Admin Control Center"
      subtitle="Create hospital & blood bank accounts, approve registrations, and monitor stock."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Users</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {overview?.totalUsers ?? '—'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-xs font-medium">Pending Approvals</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {overview?.pendingApprovals ?? '—'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-red-700">
            <span className="text-xs font-medium">Total Blood Units</span>
            <Droplets className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {overview?.totalUnits ?? '—'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-sky-700">
            <span className="text-xs font-medium">Pending Requests</span>
            <Activity className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {overview?.requestsByStatus?.PENDING ?? 0}
          </p>
        </div>
      </div>

      {/* Stock summary strip + per-bank breakdown */}
      {overview?.stockByGroup && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Network Blood Stock</h2>
          <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
            {Object.entries(BLOOD_GROUP_MAP).map(([key, label]) => (
              <div
                key={key}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center"
              >
                <p className="text-xs font-semibold text-red-700">{label}</p>
                <p className="mt-0.5 text-lg font-semibold text-slate-900">
                  {overview.stockByGroup[key] ?? 0}
                </p>
              </div>
            ))}
          </div>

          {bankStock.length > 0 && (
            <div className="mt-5 overflow-x-auto border-t border-slate-100 pt-4">
              <h3 className="mb-2 text-xs font-semibold text-slate-700">Stock by Blood Bank</h3>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Blood Bank</th>
                    <th className="px-3 py-2">Area</th>
                    {Object.entries(BLOOD_GROUP_MAP).map(([key, label]) => (
                      <th key={key} className="px-2 py-2 text-center text-red-700">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bankStock.map((bank) => {
                    const map = Object.fromEntries(
                      bank.stock.map((s) => [s.bloodGroup, s.unitsAvailable])
                    );
                    return (
                      <tr key={bank.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium text-slate-900">{bank.name}</td>
                        <td className="px-3 py-2 text-slate-500">
                          {bank.area}, {bank.city}
                        </td>
                        {Object.keys(BLOOD_GROUP_MAP).map((bgKey) => (
                          <td key={bgKey} className="px-2 py-2 text-center font-medium text-slate-800">
                            {map[bgKey] ?? 0}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Actions + Users table */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-1 text-sm font-semibold text-slate-900">Users &amp; Approvals</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadData(filterRole, filterStatus, searchQuery);
              }}
              className="flex items-center gap-1"
            >
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or email..."
                className="w-40 rounded-lg border border-slate-300 px-2.5 py-1 text-xs outline-none focus:border-red-600 sm:w-48"
              />
              <button
                type="submit"
                className="inline-flex items-center rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                aria-label="Search users"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 outline-none"
            >
              <option value="">All roles</option>
              <option value="BLOOD_BANK">Blood Banks</option>
              <option value="HOSPITAL">Hospitals</option>
              <option value="DONOR">Donors</option>
              <option value="REQUESTER">Requesters</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 outline-none"
            >
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setModalType('HOSPITAL')}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Hospital
            </button>
            <button
              onClick={() => setModalType('BLOOD_BANK')}
              className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Blood Bank
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{displayName(u)}</td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{u.role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          STATUS_BADGE[u.status] || ''
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== 'ADMIN' && (
                        <div className="inline-flex items-center gap-1.5">
                          {u.status !== 'APPROVED' && (
                            <button
                              onClick={() => handleStatusChange(u.id, 'APPROVED')}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3 w-3" />
                              Approve
                            </button>
                          )}
                          {u.status !== 'REJECTED' && (
                            <button
                              onClick={() => handleStatusChange(u.id, 'REJECTED')}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                            >
                              <X className="h-3 w-3" />
                              Reject
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center rounded-md border border-slate-200 p-1 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                            aria-label={`Delete ${u.email}`}
                            title="Delete user"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
      </div>

      {/* Recent Blood Requests Monitor */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Blood Requests Monitor ({requests.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Requester</th>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Urgency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Area</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-slate-500">
                    No blood requests recorded yet.
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs font-medium text-slate-900">
                      {r.requesterUser?.hospitalProfile?.name ||
                        r.requesterUser?.bloodBankProfile?.name ||
                        r.requesterUser?.donorProfile?.fullName ||
                        r.requesterUser?.requesterProfile?.fullName ||
                        r.requesterUser?.email}
                      <span className="ml-1 text-slate-400">({r.requesterRole})</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {r.targetUser?.bloodBankProfile?.name ||
                        r.targetUser?.donorProfile?.fullName ||
                        r.targetType}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-red-700">
                      {BLOOD_GROUP_MAP[r.bloodGroup]} · {r.units} u
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">{r.urgency}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800">{r.status}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {r.area}, {r.city}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Hospital / Blood Bank Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="scroll-contain max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Create {modalType === 'HOSPITAL' ? 'Hospital' : 'Blood Bank'} Account
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrg} className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Name</label>
                <input
                  required
                  value={orgForm.name}
                  onChange={(e) => setOrgForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  {modalType === 'HOSPITAL' ? 'Registration No.' : 'License No.'}
                </label>
                <input
                  required
                  value={orgForm.code}
                  onChange={(e) => setOrgForm((p) => ({ ...p, code: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
                <input
                  required
                  value={orgForm.phone}
                  onChange={(e) => setOrgForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  required
                  value={orgForm.email}
                  onChange={(e) => setOrgForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={orgForm.password}
                  onChange={(e) => setOrgForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
                <input
                  required
                  value={orgForm.address}
                  onChange={(e) => setOrgForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Area</label>
                <input
                  required
                  value={orgForm.area}
                  onChange={(e) => setOrgForm((p) => ({ ...p, area: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                <input
                  required
                  value={orgForm.city}
                  onChange={(e) => setOrgForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-red-600"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Location Pin
                </label>
                <MapPicker
                  value={{ lat: orgForm.lat, lng: orgForm.lng }}
                  onChange={({ lat, lng }) => setOrgForm((p) => ({ ...p, lat, lng }))}
                  height="200px"
                />
              </div>
              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                >
                  {creating ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
