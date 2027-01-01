import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import {
  loginSchema,
  registerDonorSchema,
  registerRequesterSchema,
} from './auth.schema.js';
import * as authController from './auth.controller.js';

const router = Router();

router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.post(
  '/register/donor',
  validate(registerDonorSchema),
  asyncHandler(authController.registerDonor)
);
router.post(
  '/register/requester',
  validate(registerRequesterSchema),
  asyncHandler(authController.registerRequester)
);
router.get('/me', authenticate, asyncHandler(authController.me));

export default router;
