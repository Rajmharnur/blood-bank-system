import { z } from 'zod';
import { ALL_BLOOD_GROUPS } from '../../constants/bloodGroups.js';

export const createRequestSchema = z.object({
  targetType: z.enum(['BLOOD_BANK', 'DONOR']),
  targetUserId: z.string().min(1).optional(),
  bloodGroup: z.enum(ALL_BLOOD_GROUPS),
  units: z.coerce.number().int().min(1).max(20).default(1),
  urgency: z.enum(['NORMAL', 'URGENT', 'CRITICAL']).default('NORMAL'),
  area: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  notes: z.string().max(500).optional(),
});

export const respondRequestSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'FULFILLED', 'CANCELLED']),
  responseNotes: z.string().max(500).optional(),
});
