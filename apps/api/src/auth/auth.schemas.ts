import { z } from 'zod';

const password = z
  .string()
  .min(8, 'Password must have at least 8 characters.')
  .max(72);

export const registerSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  displayName: z.string().trim().min(2).max(60),
  password,
  role: z.enum(['BUYER', 'SELLER']),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});
