import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/rbac.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const updateDonorProfileSchema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().min(7).max(20).optional(),
  weightKg: z.coerce.number().min(30).max(250).optional().nullable(),
  area: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  lat: z.coerce.number().min(-90).max(90).optional().nullable(),
  lng: z.coerce.number().min(-180).max(180).optional().nullable(),
});

const availabilitySchema = z.object({
  isAvailable: z.boolean(),
});

const router = Router();
router.use(authenticate, requireRole('DONOR'));

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const donor = await prisma.donor.findUnique({
      where: { id: req.user.donorProfile.id },
      include: {
        user: { select: { email: true, phone: true, status: true } },
        verifiedByBank: { select: { id: true, name: true, city: true, area: true } },
      },
    });
    res.json({ donor });
  })
);

router.patch(
  '/profile',
  validate(updateDonorProfileSchema),
  asyncHandler(async (req, res) => {
    const { phone, ...data } = req.validated;
    const donor = await prisma.$transaction(async (tx) => {
      if (phone !== undefined) {
        await tx.user.update({ where: { id: req.user.id }, data: { phone } });
      }
      return tx.donor.update({
        where: { id: req.user.donorProfile.id },
        data,
        include: {
          user: { select: { email: true, phone: true, status: true } },
          verifiedByBank: { select: { id: true, name: true, city: true, area: true } },
        },
      });
    });
    res.json({ donor });
  })
);

router.patch(
  '/availability',
  validate(availabilitySchema),
  asyncHandler(async (req, res) => {
    const donor = await prisma.donor.update({
      where: { id: req.user.donorProfile.id },
      data: { isAvailable: req.validated.isAvailable },
    });
    res.json({ donor });
  })
);

router.get(
  '/donations',
  asyncHandler(async (req, res) => {
    const donations = await prisma.donation.findMany({
      where: { donorId: req.user.donorProfile.id },
      orderBy: { donatedAt: 'desc' },
      include: {
        bloodBank: { select: { id: true, name: true, address: true, area: true, city: true } },
        certificate: true,
      },
    });
    res.json({ donations });
  })
);

export default router;
