import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/auth.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { streamDonationCertificate } from '../../utils/pdfCertificate.js';

const router = Router();

router.get(
  '/:donationId/pdf',
  authenticate,
  asyncHandler(async (req, res) => {
    const { donationId } = req.params;

    const donation = await prisma.donation.findUnique({
      where: { id: donationId },
      include: {
        donor: true,
        bloodBank: true,
        certificate: true,
      },
    });

    if (!donation || !donation.certificate) {
      return res.status(404).json({ error: 'Donation certificate not found' });
    }

    const isAdmin = req.user.role === 'ADMIN';
    const isOwningDonor = req.user.donorProfile?.id === donation.donorId;
    const isIssuingBank = req.user.bloodBankProfile?.id === donation.bloodBankId;

    if (!isAdmin && !isOwningDonor && !isIssuingBank) {
      return res.status(403).json({ error: 'Forbidden: you cannot access this certificate' });
    }

    streamDonationCertificate(res, {
      certificateCode: donation.certificate.certificateCode,
      donorName: donation.donor.fullName,
      bloodGroup: donation.bloodGroup,
      bloodBankName: donation.bloodBank.name,
      bloodBankAddress: `${donation.bloodBank.address}, ${donation.bloodBank.city}`,
      units: donation.units,
      donatedAt: donation.donatedAt,
      issuedAt: donation.certificate.issuedAt,
      inline: req.query.inline === '1' || req.query.inline === 'true',
    });
  })
);

export default router;
