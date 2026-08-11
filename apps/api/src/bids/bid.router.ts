import { AuctionStatus, Prisma } from '@prisma/client';
import { Router } from 'express';
import type { Server } from 'socket.io';
import { z } from 'zod';

import { requireAuthentication, requireRole, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';

export const bidRouter = Router();
const bidSchema = z.object({ amount: z.coerce.number().positive() });

bidRouter.post('/auctions/:auctionId/bids', requireAuthentication, requireRole('BUYER'), async (request: AuthenticatedRequest, response) => {
  const parsed = bidSchema.safeParse(request.body);
  if (!parsed.success) return response.status(400).json({ message: 'Enter a valid bid amount.' });
  const auctionId = request.params.auctionId as string;
  try {
    const bid = await prisma.$transaction(async (transaction) => {
      const auction = await transaction.auction.findUnique({ where: { id: auctionId } });
      if (!auction || auction.status !== AuctionStatus.LIVE || !auction.endsAt || auction.endsAt <= new Date()) throw new Error('This auction is not accepting bids.');
      if (auction.sellerId === request.auth!.userId) throw new Error('Sellers cannot bid on their own auction.');
      const minimum = new Prisma.Decimal(auction.currentPrice).plus(auction.minimumIncrement);
      if (new Prisma.Decimal(parsed.data.amount).lt(minimum)) throw new Error(`Bid must be at least ₹${minimum.toFixed(2)}.`);
      const created = await transaction.bid.create({ data: { auctionId, bidderId: request.auth!.userId, amount: new Prisma.Decimal(parsed.data.amount) } });
      await transaction.auction.update({ where: { id: auctionId }, data: { currentPrice: created.amount } });
      await transaction.auditLog.create({ data: { actorId: request.auth!.userId, auctionId, entityType: 'Auction', entityId: auctionId, action: 'BID_PLACED', details: { amount: parsed.data.amount } } });
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    const io = request.app.get('io') as Server | undefined;
    io?.to(`auction:${auctionId}`).emit('auction:bid', { auctionId, amount: bid.amount.toString() });
    return response.status(201).json({ bid });
  } catch (error) {
    return response.status(409).json({ message: (error as Error).message });
  }
});
