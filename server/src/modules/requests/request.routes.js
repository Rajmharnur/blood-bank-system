import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { authenticate } from '../../middleware/auth.js';
import { requireApproved } from '../../middleware/rbac.js';
import { validate } from '../../middleware/validate.js';
import { createRequestSchema, respondRequestSchema } from './request.schema.js';
import * as ctrl from './request.controller.js';

const router = Router();
router.use(authenticate, requireApproved);

router.post('/', validate(createRequestSchema), asyncHandler(ctrl.createRequest));
router.get('/sent', asyncHandler(ctrl.listSentRequests));
router.get('/incoming', asyncHandler(ctrl.listIncomingRequests));
router.patch('/:id/respond', validate(respondRequestSchema), asyncHandler(ctrl.respondToRequest));

export default router;
