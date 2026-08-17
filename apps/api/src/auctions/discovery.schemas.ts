import { z } from 'zod';

export const discoveryQuerySchema = z.object({
  query: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  status: z.enum(['SCHEDULED', 'LIVE']).optional(),
  sort: z
    .enum(['newest', 'endingSoon', 'priceLow', 'priceHigh'])
    .default('newest'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(24).default(12),
});
