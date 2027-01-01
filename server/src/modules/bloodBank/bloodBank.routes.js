import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { authenticate } from '../../middleware/auth.js';
import { requireApproved, requireRole } from '../../middleware/rbac.js';
import { validate } from '../../middleware/validate.js';
import {
  logDonationSchema,
  updateBankProfileSchema,
  updateStockSchema,
  verifyDonorSchema,
} from './bloodBank.schema.js';
import * as ctrl from './bloodBank.controller.js';

const router = Router();
router.use(authenticate, requireRole('BLOOD_BANK'), requireApproved);

router.get('/me', asyncHandler(ctrl.getMyBankOverview));
router.patch('/profile', validate(updateBankProfileSchema), asyncHandler(ctrl.updateBankProfile));
router.patch('/stock', validate(updateStockSchema), asyncHandler(ctrl.upsertStock));
router.get('/donors', asyncHandler(ctrl.listDonors));
router.patch(
  '/donors/:donorId/verify',
  validate(verifyDonorSchema),
  asyncHandler(ctrl.verifyDonor)
);
router.post(
  '/donations',
  validate(logDonationSchema),
  asyncHandler(ctrl.logDonationAndIssueCertificate)
);

export default router;
