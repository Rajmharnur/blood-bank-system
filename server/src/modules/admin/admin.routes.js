import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { authenticate } from '../../middleware/auth.js';
import { requireApproved, requireRole } from '../../middleware/rbac.js';
import { validate } from '../../middleware/validate.js';
import {
  createBloodBankSchema,
  createHospitalSchema,
  updateUserStatusSchema,
} from './admin.schema.js';
import * as adminController from './admin.controller.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'), requireApproved);

router.get('/overview', asyncHandler(adminController.getOverview));
router.get('/users', asyncHandler(adminController.listUsers));
router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  asyncHandler(adminController.updateUserStatus)
);
router.post(
  '/hospitals',
  validate(createHospitalSchema),
  asyncHandler(adminController.createHospital)
);
router.post(
  '/blood-banks',
  validate(createBloodBankSchema),
  asyncHandler(adminController.createBloodBank)
);
router.get('/requests', asyncHandler(adminController.listAllRequests));
router.get('/stock', asyncHandler(adminController.listAllStock));
router.delete('/users/:id', asyncHandler(adminController.deleteUser));

export default router;
