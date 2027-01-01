import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getNearbyLocations } from './map.controller.js';

const router = Router();

router.get('/nearby', asyncHandler(getNearbyLocations));

export default router;
