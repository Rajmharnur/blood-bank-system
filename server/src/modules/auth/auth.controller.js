import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { signToken } from '../../utils/jwt.js';

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

export async function login(req, res) {
  const { email, password, expectedRole } = req.validated;

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    include: {
      bloodBankProfile: true,
      hospitalProfile: true,
      donorProfile: true,
      requesterProfile: true,
    },
  });

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.role !== expectedRole) {
    return res.status(403).json({
      error: `This account is registered as ${user.role}. Please use the ${user.role} login portal.`,
    });
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.status === 'REJECTED') {
    return res.status(403).json({
      error: 'Your account registration was rejected by the admin.',
      status: user.status,
    });
  }

  const token = signToken({
    sub: user.id,
    role: user.role,
    status: user.status,
  });

  res.json({
    token,
    user: sanitizeUser(user),
  });
}

export async function registerDonor(req, res) {
  const data = req.validated;
  const email = data.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'DONOR',
      status: 'PENDING',
      phone: data.phone,
      donorProfile: {
        create: {
          fullName: data.fullName,
          bloodGroup: data.bloodGroup,
          dob: data.dob ? new Date(data.dob) : null,
          weightKg: data.weightKg ?? null,
          verificationStatus: 'UNVERIFIED',
          isAvailable: true,
          area: data.area,
          city: data.city,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
        },
      },
      notifications: {
        create: {
          title: 'Registration Received',
          message:
            'Your donor registration is pending admin approval. Afterward, visit a nearby blood bank for health testing and profile verification.',
          type: 'ACCOUNT_STATUS',
        },
      },
    },
    include: { donorProfile: true },
  });

  const token = signToken({
    sub: user.id,
    role: user.role,
    status: user.status,
  });

  res.status(201).json({
    message:
      'Donor registration submitted. Visit a blood bank after approval for testing and verification.',
    token,
    user: sanitizeUser(user),
  });
}

export async function registerRequester(req, res) {
  const data = req.validated;
  const email = data.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: 'REQUESTER',
      status: 'PENDING',
      phone: data.phone,
      requesterProfile: {
        create: {
          fullName: data.fullName,
          area: data.area,
          city: data.city,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
        },
      },
      notifications: {
        create: {
          title: 'Registration Received',
          message: 'Your requester account is pending admin approval.',
          type: 'ACCOUNT_STATUS',
        },
      },
    },
    include: { requesterProfile: true },
  });

  const token = signToken({
    sub: user.id,
    role: user.role,
    status: user.status,
  });

  res.status(201).json({
    message: 'Requester registration submitted and pending admin approval.',
    token,
    user: sanitizeUser(user),
  });
}

export async function me(req, res) {
  res.json({ user: req.user });
}
