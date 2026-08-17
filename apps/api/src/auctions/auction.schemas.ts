import { AuctionStatus } from '@prisma/client';
import { z } from 'zod';

const money = z.coerce.number().positive().max(9999999999);
export const createAuctionSchema = z.object({
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(20).max(5000),
  category: z.string().trim().min(2).max(60),
  startingPrice: money,
  reservePrice: money.optional(),
  minimumIncrement: money,
});

export const updateAuctionSchema = createAuctionSchema.partial();
export const scheduleAuctionSchema = z
  .object({
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
  })
  .refine((data) => data.startsAt > new Date() && data.endsAt > data.startsAt, {
    message: 'Start must be in the future and end must be after start.',
  });

export const reviewAuctionSchema = z.object({
  decision: z.enum(['APPROVED', 'CHANGES_REQUESTED', 'CANCELLED']),
  note: z.string().trim().min(3).max(1000),
});

export const systemTransitionSchema = z.object({
  status: z.nativeEnum(AuctionStatus),
});
