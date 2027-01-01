import { z } from 'zod';
import { ALL_BLOOD_GROUPS } from '../../constants/bloodGroups.js';

export const updateStockSchema = z.object({
  bloodGroup: z.enum(ALL_BLOOD_GROUPS),
  unitsAvailable: z.coerce.number().int().min(0).max(10000),
});

export const updateBankProfileSchema = z.object({
  name: z.string().min(2).max(160),
  phone: z.string().min(7).max(20).optional(),
  address: z.string().min(4).max(255),
  area: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export const verifyDonorSchema = z.object({
  verificationStatus: z.enum(['TESTED_PASS', 'TESTED_FAIL']),
  verificationNotes: z.string().max(500).optional(),
});

export const logDonationSchema = z.object({
  donorId: z.string().min(1),
  bloodGroup: z.enum(ALL_BLOOD_GROUPS).optional(),
  units: z.coerce.number().int().min(1).max(5).default(1),
  remarks: z.string().max(500).optional(),
  addToStock: z.boolean().default(true),
  requestId: z.string().optional(),
});
