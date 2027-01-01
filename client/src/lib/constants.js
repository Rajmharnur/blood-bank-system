export const ROLES = {
  DONOR: {
    key: 'DONOR',
    label: 'Donor',
    path: '/login/donor',
    dashboard: '/dashboard/donor',
    registerPath: '/register/donor',
    accent: 'text-red-700',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    description: 'Donate blood, track history, download certificates, and respond to requests.',
    demoEmail: 'arjun.donor@lifelink.local',
    demoPass: 'Donor@123',
  },
  REQUESTER: {
    key: 'REQUESTER',
    label: 'Requester',
    path: '/login/requester',
    dashboard: '/dashboard/requester',
    registerPath: '/register/requester',
    accent: 'text-emerald-700',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    description: 'Search blood by area, send requests to donors, and track status live.',
    demoEmail: 'rohan.req@lifelink.local',
    demoPass: 'Requester@123',
  },
  HOSPITAL: {
    key: 'HOSPITAL',
    label: 'Hospital',
    path: '/login/hospital',
    dashboard: '/dashboard/hospital',
    accent: 'text-sky-700',
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    description: 'View available blood groups, request stock, and locate nearby blood banks.',
    demoEmail: 'rubyhospital@lifelink.local',
    demoPass: 'Hospital@123',
  },
  BLOOD_BANK: {
    key: 'BLOOD_BANK',
    label: 'Blood Bank',
    path: '/login/blood-bank',
    dashboard: '/dashboard/blood-bank',
    accent: 'text-rose-700',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    description: 'Manage inventory, verify donors, handle hospital requests, and issue certificates.',
    demoEmail: 'citybank@lifelink.local',
    demoPass: 'Bank@123',
  },
  ADMIN: {
    key: 'ADMIN',
    label: 'Admin',
    path: '/login/admin',
    dashboard: '/dashboard/admin',
    accent: 'text-slate-800',
    badge: 'bg-slate-100 text-slate-800 ring-slate-300',
    description: 'Create hospital & blood bank accounts, approve users, and monitor stock.',
    demoEmail: 'admin@lifelink.local',
    demoPass: 'Admin@123',
  },
};

export const BLOOD_GROUPS = [
  { value: 'A_POS', label: 'A+' },
  { value: 'A_NEG', label: 'A-' },
  { value: 'B_POS', label: 'B+' },
  { value: 'B_NEG', label: 'B-' },
  { value: 'AB_POS', label: 'AB+' },
  { value: 'AB_NEG', label: 'AB-' },
  { value: 'O_POS', label: 'O+' },
  { value: 'O_NEG', label: 'O-' },
];

export const BLOOD_GROUP_MAP = Object.fromEntries(
  BLOOD_GROUPS.map((g) => [g.value, g.label])
);

export const DEFAULT_MAP_CENTER = [18.5204, 73.8567]; // Pune
