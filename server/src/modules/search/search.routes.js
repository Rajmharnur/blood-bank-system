import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);

/**
 * Search blood banks (with available stock) and verified available donors by bloodGroup/area.
 * Strictly strips donor phone, email, and exact lat/lng until a request is ACCEPTED.
 */
router.get(
  '/blood',
  asyncHandler(async (req, res) => {
    const { bloodGroup, area } = req.query;

    const locationWhere = area
      ? {
          OR: [
            { area: { contains: String(area), mode: 'insensitive' } },
            { city: { contains: String(area), mode: 'insensitive' } },
          ],
        }
      : {};

    const [bankRows, donorRows] = await Promise.all([
      prisma.bloodBank.findMany({
        where: {
          user: { status: 'APPROVED' },
          ...locationWhere,
          ...(bloodGroup
            ? {
                stock: {
                  some: { bloodGroup: String(bloodGroup), unitsAvailable: { gt: 0 } },
                },
              }
            : {}),
        },
        include: {
          user: { select: { id: true, phone: true, email: true } },
          stock: {
            where: bloodGroup ? { bloodGroup: String(bloodGroup) } : { unitsAvailable: { gt: 0 } },
            orderBy: { bloodGroup: 'asc' },
          },
        },
      }),
      prisma.donor.findMany({
        where: {
          user: { status: 'APPROVED' },
          userId: { not: req.user.id },
          isAvailable: true,
          verificationStatus: 'TESTED_PASS',
          ...(bloodGroup ? { bloodGroup: String(bloodGroup) } : {}),
          ...locationWhere,
        },
        select: {
          id: true,
          userId: true,
          fullName: true,
          bloodGroup: true,
          area: true,
          city: true,
          lastDonationDate: true,
          // INTENTIONALLY OMITTED: phone, email, lat, lng
        },
      }),
    ]);

    res.json({
      bloodBanks: bankRows.map((b) => ({
        id: b.id,
        userId: b.user.id,
        name: b.name,
        address: b.address,
        area: b.area,
        city: b.city,
        lat: b.lat,
        lng: b.lng,
        phone: b.user.phone,
        email: b.user.email,
        stock: b.stock,
      })),
      donors: donorRows,
    });
  })
);

export default router;
