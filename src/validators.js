import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const password = z.string().min(8, 'Password must be at least 8 characters').max(72)
  .regex(/[A-Za-z]/, 'Password needs a letter').regex(/\d/, 'Password needs a number');
const phone = z.string().trim().regex(/^[+\d][\d\s-]{7,18}$/, 'Enter a valid phone number');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password,
  phone,
  role: z.enum(['customer', 'provider']).default('customer'),
  city: z.string().trim().max(60).optional(),
  provider: z.object({
    category: z.enum(['home', 'health']),
    services: z.array(objectId).min(1, 'Select at least one service'),
    title: z.string().trim().min(2).max(80),
    bio: z.string().trim().max(800).optional(),
    experience: z.coerce.number().min(0).max(60).default(0),
  }).optional(),
}).refine((d) => d.role !== 'provider' || d.provider, { message: 'Provider details are required', path: ['provider'] });

export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phone.or(z.literal('')).optional(),
  address: z.string().trim().max(250).optional(),
  city: z.string().trim().max(60).optional(),
});
export const passwordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });

export const providerProfileSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(800).optional(),
  experience: z.coerce.number().min(0).max(60).optional(),
  services: z.array(objectId).min(1).optional(),
  isAvailable: z.boolean().optional(),
  availability: z.object({
    days: z.array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])),
    from: z.string().regex(/^\d{2}:\d{2}$/),
    to: z.string().regex(/^\d{2}:\d{2}$/),
  }).optional(),
  city: z.string().trim().max(60).optional(),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(['home', 'health']),
  description: z.string().trim().min(10).max(1000),
  icon: z.string().trim().max(40).default('Wrench'),
  basePrice: z.coerce.number().min(0),
  duration: z.string().trim().max(30).default('60 min'),
  features: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  isActive: z.boolean().default(true),
});

export const bookingSchema = z.object({
  service: objectId,
  provider: objectId,
  scheduledAt: z.coerce.date(),
  address: z.string().trim().min(5).max(250),
  city: z.string().trim().max(60).optional(),
  phone,
  notes: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(['cod', 'online']),
});
export const statusSchema = z.object({ status: z.enum(['accepted', 'rejected', 'on_the_way', 'in_progress', 'completed', 'cancelled', 'pending']) });
export const paymentStatusSchema = z.object({ paymentStatus: z.enum(['unpaid', 'paid', 'refund_pending', 'refunded']) });

export const reviewSchema = z.object({ booking: objectId, rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(600).optional() });
export const complaintSchema = z.object({ booking: objectId.optional(), subject: z.string().trim().min(3).max(120), message: z.string().trim().min(10).max(1500) });
export const complaintUpdateSchema = z.object({ status: z.enum(['open', 'resolved', 'dismissed']), adminResponse: z.string().trim().max(1000).optional() });
export const rejectSchema = z.object({ reason: z.string().trim().max(300).optional() });
export const settingsSchema = z.object({ commissionRate: z.coerce.number().min(0).max(60) });
