import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { ALL_BLOOD_GROUPS, formatBloodGroup } from '../../constants/bloodGroups.js';

function getBankId(req) {
  return req.user.bloodBankProfile?.id;
}

export async function getMyBankOverview(req, res) {
  const bankId = getBankId(req);
  const bank = await prisma.bloodBank.findUnique({
    where: { id: bankId },
    include: {
      user: { select: { email: true, phone: true, status: true } },
      stock: { orderBy: { bloodGroup: 'asc' } },
      donations: {
        orderBy: { donatedAt: 'desc' },
        take: 30,
        include: {
          donor: { select: { id: true, fullName: true, bloodGroup: true } },
          certificate: true,
        },
      },
    },
  });

  // Guarantee all 8 blood groups are returned for UI clarity
  const stockByGroup = Object.fromEntries(bank.stock.map((s) => [s.bloodGroup, s]));
  const stock = ALL_BLOOD_GROUPS.map(
    (bg) => stockByGroup[bg] || { bloodGroup: bg, unitsAvailable: 0, updatedAt: null }
  );

  res.json({ bloodBank: { ...bank, stock } });
}

export async function updateBankProfile(req, res) {
  const bankId = getBankId(req);
  const { phone, ...profileData } = req.validated;

  const updated = await prisma.$transaction(async (tx) => {
    if (phone !== undefined) {
      await tx.user.update({ where: { id: req.user.id }, data: { phone } });
    }
    return tx.bloodBank.update({
      where: { id: bankId },
      data: profileData,
      include: { user: { select: { email: true, phone: true, status: true } } },
    });
  });

  res.json({ bloodBank: updated });
}

export async function upsertStock(req, res) {
  const bankId = getBankId(req);
  const { bloodGroup, unitsAvailable } = req.validated;

  const stock = await prisma.bloodStock.upsert({
    where: { bloodBankId_bloodGroup: { bloodBankId: bankId, bloodGroup } },
    update: { unitsAvailable },
    create: { bloodBankId: bankId, bloodGroup, unitsAvailable },
  });

  res.json({ stock });
}

export async function listDonors(req, res) {
  const { bloodGroup, verificationStatus, area, onlyAvailable } = req.query;
  const where = {};

  if (bloodGroup) where.bloodGroup = bloodGroup;
  if (verificationStatus) where.verificationStatus = verificationStatus;
  if (onlyAvailable === 'true') where.isAvailable = true;
  if (area) {
    where.OR = [
      { area: { contains: String(area), mode: 'insensitive' } },
      { city: { contains: String(area), mode: 'insensitive' } },
    ];
  }

  const donors = await prisma.donor.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, email: true, phone: true, status: true } },
      verifiedByBank: { select: { id: true, name: true } },
    },
  });

  res.json({ donors });
}

export async function verifyDonor(req, res) {
  const bankId = getBankId(req);
  const { donorId } = req.params;
  const { verificationStatus, verificationNotes } = req.validated;

  const existing = await prisma.donor.findUnique({ where: { id: donorId } });
  if (!existing) return res.status(404).json({ error: 'Donor not found' });

  const donor = await prisma.$transaction(async (tx) => {
    const updated = await tx.donor.update({
      where: { id: donorId },
      data: {
        verificationStatus,
        verificationNotes: verificationNotes || null,
        verifiedByBankId: bankId,
        verifiedAt: new Date(),
      },
      include: {
        user: { select: { id: true, email: true, phone: true, status: true } },
        verifiedByBank: { select: { id: true, name: true } },
      },
    });

    await tx.notification.create({
      data: {
        userId: existing.userId,
        title:
          verificationStatus === 'TESTED_PASS'
            ? 'Donor Profile Verified'
            : 'Donor Verification Update',
        message:
          verificationStatus === 'TESTED_PASS'
            ? `${req.user.bloodBankProfile.name} verified your donor profile. You can now accept donation requests.`
            : `${req.user.bloodBankProfile.name} marked your screening test as not cleared.${verificationNotes ? ` Note: ${verificationNotes}` : ''}`,
        type: 'VERIFICATION',
      },
    });

    return updated;
  });

  res.json({ donor });
}

export async function logDonationAndIssueCertificate(req, res) {
  const bankId = getBankId(req);
  const { donorId, bloodGroup, units, remarks, addToStock, requestId } = req.validated;

  const donor = await prisma.donor.findUnique({ where: { id: donorId } });
  if (!donor) return res.status(404).json({ error: 'Donor not found' });

  if (donor.verificationStatus !== 'TESTED_PASS') {
    return res.status(400).json({
      error: 'Donor must pass blood bank screening verification before logging a donation',
    });
  }

  const finalGroup = bloodGroup || donor.bloodGroup;
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const certificateCode = `CERT-${year}-${suffix}`;

  const result = await prisma.$transaction(async (tx) => {
    const donation = await tx.donation.create({
      data: {
        donorId: donor.id,
        bloodBankId: bankId,
        bloodGroup: finalGroup,
        units,
        remarks: remarks || null,
        requestId: requestId || null,
      },
    });

    const certificate = await tx.certificate.create({
      data: {
        donationId: donation.id,
        certificateCode,
        issuedByBankId: bankId,
      },
    });

    await tx.donor.update({
      where: { id: donor.id },
      data: { lastDonationDate: donation.donatedAt },
    });

    if (addToStock) {
      await tx.bloodStock.upsert({
        where: { bloodBankId_bloodGroup: { bloodBankId: bankId, bloodGroup: finalGroup } },
        update: { unitsAvailable: { increment: units } },
        create: { bloodBankId: bankId, bloodGroup: finalGroup, unitsAvailable: units },
      });
    }

    await tx.notification.create({
      data: {
        userId: donor.userId,
        title: 'Donation Certificate Ready',
        message: `Thank you for donating ${units} unit(s) of ${formatBloodGroup(finalGroup)} blood at ${req.user.bloodBankProfile.name}. Certificate ${certificateCode} is ready to download as PDF.`,
        type: 'CERTIFICATE_ISSUED',
      },
    });

    return { donation, certificate };
  });

  res.status(201).json(result);
}
