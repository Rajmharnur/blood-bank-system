import { z } from 'zod';
import { ALL_BLOOD_GROUPS } from '../../constants/bloodGroups.js';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  expectedRole: z.enum(['ADMIN', 'BLOOD_BANK', 'HOSPITAL', 'DONOR', 'REQUESTER']),
});

export const registerDonorSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().min(7, 'Enter a valid phone number').max(20),
  fullName: z.string().min(2, 'Full name is required').max(120),
  bloodGroup: z.enum(ALL_BLOOD_GROUPS),
  dob: z.string().optional(),
  weightKg: z.coerce.number().min(30).max(250).optional(),
  area: z.string().min(2, 'Area is required').max(100),
  city: z.string().min(2, 'City is required').max(100),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});

export const registerRequesterSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().min(7, 'Enter a valid phone number').max(20),
  fullName: z.string().min(2, 'Full name is required').max(120),
  area: z.string().min(2, 'Area is required').max(100),
  city: z.string().min(2, 'City is required').max(100),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
});
