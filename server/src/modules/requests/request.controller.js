import { prisma } from '../../config/prisma.js';
import { formatBloodGroup } from '../../constants/bloodGroups.js';

function getDisplayName(user) {
  if (!user) return 'Open Request';
  return (
    user.bloodBankProfile?.name ||
    user.hospitalProfile?.name ||
    user.donorProfile?.fullName ||
    user.requesterProfile?.fullName ||
    user.email
  );
}

/**
 * Enforces privacy gating:
 * For requests targeting a DONOR, phone/email/exact coordinates are withheld
 * from the requester until status is ACCEPTED or FULFILLED.
 */
function serializeRequest(request, viewer) {
  const isUnlocked =
    request.status === 'ACCEPTED' ||
    request.status === 'FULFILLED' ||
    request.targetType === 'BLOOD_BANK' ||
    viewer.role === 'ADMIN' ||
    viewer.id === request.targetUserId;

  const target = request.targetUser;
  const requester = request.requesterUser;

  const requesterProfile =
    requester?.bloodBankProfile ||
    requester?.hospitalProfile ||
    requester?.donorProfile ||
    requester?.requesterProfile;

  const targetProfile =
    target?.bloodBankProfile || target?.donorProfile;

  return {
    id: request.id,
    requesterUserId: request.requesterUserId,
    requesterRole: request.requesterRole,
    requesterName: getDisplayName(requester),
    requesterArea: requesterProfile?.area || request.area,
    requesterCity: requesterProfile?.city || request.city,
    requesterContact: isUnlocked
      ? {
          phone: requester?.phone || null,
          email: requester?.email || null,
          lat: requesterProfile?.lat ?? null,
          lng: requesterProfile?.lng ?? null,
        }
      : null,
    targetType: request.targetType,
    targetUserId: request.targetUserId,
    targetName: getDisplayName(target),
    targetArea: targetProfile?.area || null,
    targetCity: targetProfile?.city || null,
    targetContact:
      target && isUnlocked
        ? {
            phone: target.phone || null,
            email: target.email || null,
            lat: targetProfile?.lat ?? null,
            lng: targetProfile?.lng ?? null,
            address: target.bloodBankProfile?.address || null,
          }
        : null,
    contactShared: isUnlocked && request.targetType === 'DONOR',
    bloodGroup: request.bloodGroup,
    units: request.units,
    urgency: request.urgency,
    area: request.area,
    city: request.city,
    notes: request.notes,
    responseNotes: request.responseNotes,
    status: request.status,
    shareContact: request.shareContact,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

const REQUEST_INCLUDE = {
  requesterUser: {
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      bloodBankProfile: { select: { name: true, area: true, city: true, lat: true, lng: true } },
      hospitalProfile: { select: { name: true, area: true, city: true, lat: true, lng: true } },
      donorProfile: { select: { fullName: true, area: true, city: true, lat: true, lng: true } },
      requesterProfile: { select: { fullName: true, area: true, city: true, lat: true, lng: true } },
    },
  },
  targetUser: {
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      bloodBankProfile: { select: { id: true, name: true, address: true, area: true, city: true, lat: true, lng: true } },
      donorProfile: { select: { id: true, fullName: true, bloodGroup: true, area: true, city: true, lat: true, lng: true } },
    },
  },
};

export async function createRequest(req, res) {
  const { targetType, targetUserId, bloodGroup, units, urgency, area, city, notes } = req.validated;

  if (req.user.role === 'ADMIN') {
    return res.status(403).json({ error: 'Admins monitor requests and do not submit blood requests.' });
  }

  // Broadcast to matching verified donors when a Blood Bank sends a donor request without a specific targetUserId
  if (targetType === 'DONOR' && !targetUserId) {
    const matchingDonors = await prisma.donor.findMany({
      where: {
        bloodGroup,
        isAvailable: true,
        verificationStatus: 'TESTED_PASS',
        userId: { not: req.user.id },
        user: { status: 'APPROVED' },
      },
      include: { user: { select: { id: true } } },
    });

    if (matchingDonors.length === 0) {
      return res.status(404).json({
        error: `No available verified ${formatBloodGroup(bloodGroup)} donors found right now.`,
      });
    }

    const senderName =
      req.user.bloodBankProfile?.name ||
      req.user.hospitalProfile?.name ||
      req.user.donorProfile?.fullName ||
      req.user.requesterProfile?.fullName ||
      req.user.email;

    const created = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const donor of matchingDonors) {
        const br = await tx.bloodRequest.create({
          data: {
            requesterUserId: req.user.id,
            requesterRole: req.user.role,
            targetType: 'DONOR',
            targetUserId: donor.userId,
            bloodGroup,
            units,
            urgency,
            area,
            city,
            notes: notes || null,
          },
          include: REQUEST_INCLUDE,
        });
        await tx.notification.create({
          data: {
            userId: donor.userId,
            title: `${urgency} Donation Request (${formatBloodGroup(bloodGroup)})`,
            message: `${senderName} requested ${units} unit(s) of ${formatBloodGroup(bloodGroup)} blood in ${area}, ${city}.`,
            type: 'REQUEST_CREATED',
            relatedRequestId: br.id,
          },
        });
        results.push(serializeRequest(br, req.user));
      }
      return results;
    });

    return res.status(201).json({
      broadcastCount: created.length,
      requests: created,
    });
  }

  // Targeted request
  if (!targetUserId) {
    return res.status(400).json({ error: 'targetUserId is required for blood bank requests.' });
  }
  if (targetUserId === req.user.id) {
    return res.status(400).json({ error: 'You cannot send a request to yourself.' });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    include: { donorProfile: true, bloodBankProfile: true },
  });

  if (!targetUser || targetUser.status !== 'APPROVED') {
    return res.status(404).json({ error: 'Selected recipient account is unavailable.' });
  }
  if (targetUser.role !== targetType) {
    return res.status(400).json({ error: `Selected user is not a ${targetType}.` });
  }
  if (targetType === 'DONOR' && targetUser.donorProfile?.verificationStatus !== 'TESTED_PASS') {
    return res.status(400).json({ error: 'Cannot request a donor who is not yet verified.' });
  }

  const senderName =
    req.user.bloodBankProfile?.name ||
    req.user.hospitalProfile?.name ||
    req.user.donorProfile?.fullName ||
    req.user.requesterProfile?.fullName ||
    req.user.email;

  const created = await prisma.$transaction(async (tx) => {
    const br = await tx.bloodRequest.create({
      data: {
        requesterUserId: req.user.id,
        requesterRole: req.user.role,
        targetType,
        targetUserId,
        bloodGroup,
        units,
        urgency,
        area,
        city,
        notes: notes || null,
      },
      include: REQUEST_INCLUDE,
    });

    await tx.notification.create({
      data: {
        userId: targetUserId,
        title: `New ${urgency} Blood Request`,
        message: `${senderName} (${req.user.role}) requested ${units} unit(s) of ${formatBloodGroup(bloodGroup)} blood in ${area}, ${city}.`,
        type: 'REQUEST_CREATED',
        relatedRequestId: br.id,
      },
    });

    return br;
  });

  res.status(201).json({ request: serializeRequest(created, req.user) });
}

export async function listSentRequests(req, res) {
  const rows = await prisma.bloodRequest.findMany({
    where: { requesterUserId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: REQUEST_INCLUDE,
  });

  res.json({ requests: rows.map((r) => serializeRequest(r, req.user)) });
}

export async function listIncomingRequests(req, res) {
  const rows = await prisma.bloodRequest.findMany({
    where: { targetUserId: req.user.id },
    orderBy: { createdAt: 'desc' },
    include: REQUEST_INCLUDE,
  });

  res.json({ requests: rows.map((r) => serializeRequest(r, req.user)) });
}

export async function respondToRequest(req, res) {
  const { id } = req.params;
  const { status, responseNotes } = req.validated;

  const existing = await prisma.bloodRequest.findUnique({
    where: { id },
    include: REQUEST_INCLUDE,
  });

  if (!existing) return res.status(404).json({ error: 'Blood request not found' });

  const isRequester = existing.requesterUserId === req.user.id;
  const isTarget = existing.targetUserId === req.user.id;

  if (status === 'CANCELLED') {
    if (!isRequester) return res.status(403).json({ error: 'Only the requester can cancel this request.' });
    if (!['PENDING', 'ACCEPTED'].includes(existing.status)) {
      return res.status(400).json({ error: `Cannot cancel a ${existing.status} request.` });
    }
  } else {
    if (!isTarget) return res.status(403).json({ error: 'Only the recipient can respond to this request.' });
  }

  // Verified donor check before accepting a donation request
  if (
    status === 'ACCEPTED' &&
    req.user.role === 'DONOR' &&
    req.user.donorProfile?.verificationStatus !== 'TESTED_PASS'
  ) {
    return res.status(403).json({
      error: 'Please visit a blood bank for your screening test and profile verification before accepting requests.',
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    // Atomic stock deduction when a BLOOD_BANK marks a request FULFILLED
    if (status === 'FULFILLED' && existing.targetType === 'BLOOD_BANK') {
      if (existing.status === 'FULFILLED') {
        throw Object.assign(new Error('Request is already fulfilled'), { statusCode: 400 });
      }
      const bankId = req.user.bloodBankProfile?.id;
      const stockRow = await tx.bloodStock.findUnique({
        where: { bloodBankId_bloodGroup: { bloodBankId: bankId, bloodGroup: existing.bloodGroup } },
      });
      if (!stockRow || stockRow.unitsAvailable < existing.units) {
        throw Object.assign(
          new Error(
            `Insufficient ${formatBloodGroup(existing.bloodGroup)} stock (available: ${stockRow?.unitsAvailable ?? 0}, requested: ${existing.units})`
          ),
          { statusCode: 400 }
        );
      }

      await tx.bloodStock.update({
        where: { id: stockRow.id },
        data: { unitsAvailable: { decrement: existing.units } },
      });
    }

    const shareContact =
      existing.targetType === 'DONOR' && (status === 'ACCEPTED' || status === 'FULFILLED')
        ? true
        : existing.shareContact;

    const br = await tx.bloodRequest.update({
      where: { id },
      data: {
        status,
        shareContact,
        responseNotes: responseNotes ?? existing.responseNotes,
      },
      include: REQUEST_INCLUDE,
    });

    const responderName = getDisplayName(br.targetUser);
    const notifyUserId = status === 'CANCELLED' ? existing.targetUserId : existing.requesterUserId;
    if (notifyUserId) {
      await tx.notification.create({
        data: {
          userId: notifyUserId,
          title: `Request ${status}`,
          message:
            status === 'ACCEPTED' && existing.targetType === 'DONOR'
              ? `${responderName} accepted your ${formatBloodGroup(existing.bloodGroup)} request. Contact details and location are now unlocked.`
              : `Your ${formatBloodGroup(existing.bloodGroup)} request (${existing.units} unit(s)) was marked ${status}.`,
          type: 'REQUEST_UPDATED',
          relatedRequestId: br.id,
        },
      });
    }

    return br;
  });

  res.json({ request: serializeRequest(updated, req.user) });
}
