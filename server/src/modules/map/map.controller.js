import { prisma } from '../../config/prisma.js';
import { haversineDistanceKm } from '../../utils/distance.js';

export async function getNearbyLocations(req, res) {
  const { lat, lng, radiusKm = '50', type = 'all', bloodGroup, area } = req.query;

  const hasCoords = lat !== undefined && lng !== undefined && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng));
  const originLat = hasCoords ? Number(lat) : null;
  const originLng = hasCoords ? Number(lng) : null;
  const maxRadius = Number(radiusKm) || 50;

  const areaFilter = area
    ? {
        OR: [
          { area: { contains: String(area), mode: 'insensitive' } },
          { city: { contains: String(area), mode: 'insensitive' } },
        ],
      }
    : {};

  let bloodBanks = [];
  let hospitals = [];

  if (type === 'all' || type === 'blood_bank') {
    const rows = await prisma.bloodBank.findMany({
      where: {
        user: { status: 'APPROVED' },
        ...areaFilter,
      },
      include: {
        stock: bloodGroup ? { where: { bloodGroup } } : true,
        user: { select: { phone: true, email: true } },
      },
    });

    bloodBanks = rows
      .map((b) => ({
        id: b.id,
        type: 'BLOOD_BANK',
        name: b.name,
        licenseNo: b.licenseNo,
        address: b.address,
        area: b.area,
        city: b.city,
        lat: b.lat,
        lng: b.lng,
        phone: b.user.phone,
        email: b.user.email,
        stock: b.stock,
        distanceKm: hasCoords ? haversineDistanceKm(originLat, originLng, b.lat, b.lng) : null,
      }))
      .filter((b) => (!hasCoords ? true : b.distanceKm <= maxRadius))
      .filter((b) =>
        bloodGroup ? b.stock.some((s) => s.bloodGroup === bloodGroup && s.unitsAvailable > 0) : true
      )
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }

  if (type === 'all' || type === 'hospital') {
    const rows = await prisma.hospital.findMany({
      where: {
        user: { status: 'APPROVED' },
        ...areaFilter,
      },
      include: {
        user: { select: { phone: true, email: true } },
      },
    });

    hospitals = rows
      .map((h) => ({
        id: h.id,
        type: 'HOSPITAL',
        name: h.name,
        registrationNo: h.registrationNo,
        address: h.address,
        area: h.area,
        city: h.city,
        lat: h.lat,
        lng: h.lng,
        phone: h.user.phone,
        email: h.user.email,
        distanceKm: hasCoords ? haversineDistanceKm(originLat, originLng, h.lat, h.lng) : null,
      }))
      .filter((h) => (!hasCoords ? true : h.distanceKm <= maxRadius))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }

  res.json({ bloodBanks, hospitals });
}
