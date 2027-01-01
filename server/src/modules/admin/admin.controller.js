import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { ALL_BLOOD_GROUPS } from '../../constants/bloodGroups.js';

export async function getOverview(_req, res) {
  const [
    totalUsers,
    pendingApprovals,
    roleCounts,
    stockTotals,
    requestCounts,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: 'PENDING' } }),
    prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    prisma.bloodStock.groupBy({
      by: ['bloodGroup'],
      _sum: { unitsAvailable: true },
    }),
    prisma.bloodRequest.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);

  const totalUnits = stockTotals.reduce(
    (sum, item) => sum + (item._sum.unitsAvailable || 0),
    0
  );

  res.json({
    totalUsers,
    pendingApprovals,
    totalUnits,
    roles: roleCounts.reduce((acc, r) => ({ ...acc, [r.role]: r._count._all }), {}),
    stockByGroup: stockTotals.reduce(
      (acc, s) => ({ ...acc, [s.bloodGroup]: s._sum.unitsAvailable || 0 }),
      {}
    ),
    requestsByStatus: requestCounts.reduce(
      (acc, r) => ({ ...acc, [r.status]: r._count._all }),
      {}
    ),
  });
}

export async function listUsers(req, res) {
  const { role, status, search } = req.query;
  const where = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { email: { contains: q, mode: 'insensitive' } },
      { bloodBankProfile: { name: { contains: q, mode: 'insensitive' } } },
      { hospitalProfile: { name: { contains: q, mode: 'insensitive' } } },
      { donorProfile: { fullName: { contains: q, mode: 'insensitive' } } },
      { requesterProfile: { fullName: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      phone: true,
      createdAt: true,
      bloodBankProfile: { select: { id: true, name: true, licenseNo: true, area: true, city: true } },
      hospitalProfile: { select: { id: true, name: true, registrationNo: true, area: true, city: true } },
      donorProfile: {
        select: {
          id: true,
          fullName: true,
          bloodGroup: true,
          verificationStatus: true,
          isAvailable: true,
          area: true,
          city: true,
        },
      },
      requesterProfile: { select: { id: true, fullName: true, area: true, city: true } },
    },
  });

  res.json({ users });
}

export async function updateUserStatus(req, res) {
  const { id } = req.params;
  const { status } = req.validated;

  const user = await prisma.user.update({
    where: { id },
    data: {
      status,
      notifications: {
        create: {
          title: `Account ${status}`,
          message:
            status === 'APPROVED'
              ? 'Your account has been approved by the administrator.'
              : `Your account status was updated to ${status}.`,
          type: 'ACCOUNT_STATUS',
        },
      },
    },
    select: { id: true, email: true, role: true, status: true },
  });

  res.json({ user });
}

export async function createHospital(req, res) {
  const data = req.validated;
  const email = data.email.toLowerCase().trim();
  const passwordHash = await bcrypt.hash(data.password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'HOSPITAL',
      status: 'APPROVED',
      phone: data.phone,
      hospitalProfile: {
        create: {
          name: data.name,
          registrationNo: data.registrationNo,
          address: data.address,
          area: data.area,
          city: data.city,
          lat: data.lat,
          lng: data.lng,
        },
      },
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      phone: true,
      hospitalProfile: true,
    },
  });

  res.status(201).json({ hospital: user });
}

export async function createBloodBank(req, res) {
  const data = req.validated;
  const email = data.email.toLowerCase().trim();
  const passwordHash = await bcrypt.hash(data.password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'BLOOD_BANK',
      status: 'APPROVED',
      phone: data.phone,
      bloodBankProfile: {
        create: {
          name: data.name,
          licenseNo: data.licenseNo,
          address: data.address,
          area: data.area,
          city: data.city,
          lat: data.lat,
          lng: data.lng,
          stock: {
            createMany: {
              data: ALL_BLOOD_GROUPS.map((bloodGroup) => ({
                bloodGroup,
                unitsAvailable: 0,
              })),
            },
          },
        },
      },
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      phone: true,
      bloodBankProfile: { include: { stock: true } },
    },
  });

  res.status(201).json({ bloodBank: user });
}

export async function listAllRequests(_req, res) {
  const requests = await prisma.bloodRequest.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      requesterUser: {
        select: {
          id: true,
          email: true,
          role: true,
          hospitalProfile: { select: { name: true } },
          bloodBankProfile: { select: { name: true } },
          donorProfile: { select: { fullName: true } },
          requesterProfile: { select: { fullName: true } },
        },
      },
      targetUser: {
        select: {
          id: true,
          email: true,
          role: true,
          bloodBankProfile: { select: { name: true } },
          donorProfile: { select: { fullName: true } },
        },
      },
    },
  });

  res.json({ requests });
}

export async function listAllStock(_req, res) {
  const banks = await prisma.bloodBank.findMany({
    orderBy: { name: 'asc' },
    include: {
      stock: { orderBy: { bloodGroup: 'asc' } },
      user: { select: { email: true, phone: true, status: true } },
    },
  });

  res.json({ bloodBanks: banks });
}

export async function deleteUser(req, res) {
  const { id } = req.params;
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own admin account' });
  }
  const target = await prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (target.role === 'ADMIN') {
    return res.status(403).json({ error: 'Admin accounts cannot be deleted from this panel' });
  }

  await prisma.user.delete({ where: { id } });
  res.json({ ok: true, deletedId: id });
}
