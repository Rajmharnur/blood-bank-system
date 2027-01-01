import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import { requireApproved, requireRole } from '../../middleware/rbac.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const updateHospitalSchema = z.object({
  name: z.string().min(2).max(160),
  phone: z.string().min(7).max(20).optional(),
  address: z.string().min(4).max(255),
  area: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

const router = Router();
router.use(authenticate, requireRole('HOSPITAL'), requireApproved);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const hospital = await prisma.hospital.findUnique({
      where: { id: req.user.hospitalProfile.id },
      include: { user: { select: { email: true, phone: true, status: true } } },
    });
    res.json({ hospital });
  })
);

router.patch(
  '/profile',
  validate(updateHospitalSchema),
  asyncHandler(async (req, res) => {
    const { phone, ...data } = req.validated;
    const hospital = await prisma.$transaction(async (tx) => {
      if (phone !== undefined) {
        await tx.user.update({ where: { id: req.user.id }, data: { phone } });
      }
      return tx.hospital.update({
        where: { id: req.user.hospitalProfile.id },
        data,
        include: { user: { select: { email: true, phone: true, status: true } } },
      });
    });
    res.json({ hospital });
  })
);

export default router;
