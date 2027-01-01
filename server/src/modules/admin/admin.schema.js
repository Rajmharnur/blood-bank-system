import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PENDING']),
});

export const createHospitalSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(7).max(20),
  name: z.string().min(2).max(160),
  registrationNo: z.string().min(2).max(80),
  address: z.string().min(4).max(255),
  area: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export const createBloodBankSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().min(7).max(20),
  name: z.string().min(2).max(160),
  licenseNo: z.string().min(2).max(80),
  address: z.string().min(4).max(255),
  area: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});
