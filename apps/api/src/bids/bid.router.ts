import { AuctionStatus, Prisma } from '@prisma/client';
import { Router } from 'express';
import type { Server } from 'socket.io';
import { z } from 'zod';

import {
  requireAuthentication,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { notify } from '../notifications/notification.service.js';

export const bidRouter = Router();
const bidSchema = z.object({ amount: z.coerce.number().positive() });

bidRouter.post(
  '/auctions/:auctionId/bids',
  requireAuthentication,
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const parsed = bidSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({ message: 'Enter a valid bid amount.' });
    const auctionId = request.params.auctionId as string;
    try {
      const outcome = await prisma.$transaction(
        async (transaction) => {
          const auction = await transaction.auction.findUnique({
            where: { id: auctionId },
          });
          if (
            !auction ||
            auction.status !== AuctionStatus.LIVE ||
            !auction.endsAt ||
            auction.endsAt <= new Date()
          )
            throw new Error('This auction is not accepting bids.');
          if (auction.sellerId === request.auth!.userId)
            throw new Error('Sellers cannot bid on their own auction.');
          const minimum = new Prisma.Decimal(auction.currentPrice).plus(
            auction.minimumIncrement,
          );
          if (new Prisma.Decimal(parsed.data.amount).lt(minimum))
            throw new Error(`Bid must be at least ₹${minimum.toFixed(2)}.`);
          const previousHighestBid = await transaction.bid.findFirst({
            where: { auctionId },
            orderBy: [{ amount: 'desc' }, { createdAt: 'asc' }],
          });
          const created = await transaction.bid.create({
            data: {
              auctionId,
              bidderId: request.auth!.userId,
              amount: new Prisma.Decimal(parsed.data.amount),
            },
          });
          await transaction.auction.update({
            where: { id: auctionId },
            data: { currentPrice: created.amount },
          });
          await transaction.auditLog.create({
            data: {
              actorId: request.auth!.userId,
              auctionId,
              entityType: 'Auction',
              entityId: auctionId,
              action: 'BID_PLACED',
              details: { amount: parsed.data.amount },
            },
          });
          // Treat the just-placed manual bid as one competitor, then let every
          // active auto-bid compete at once.  The highest maximum wins, but only
          // pays one increment above the next-highest competing amount.
          const autoBids = await transaction.autoBid.findMany({
            where: { auctionId, isActive: true },
            orderBy: [{ maximum: 'desc' }, { createdAt: 'asc' }],
          });
          const [winner, runnerUp] = autoBids;
          if (!winner)
            return {
              bid: created,
              price: created.amount,
              outbidUserId: previousHighestBid?.bidderId,
            };

          const competingAmount = runnerUp
            ? Prisma.Decimal.max(runnerUp.maximum, created.amount)
            : created.amount;
          if (winner.maximum.lte(competingAmount))
            return {
              bid: created,
              price: created.amount,
              outbidUserId: previousHighestBid?.bidderId,
            };

          const resolvedPrice = Prisma.Decimal.min(
            winner.maximum,
            competingAmount.plus(auction.minimumIncrement),
          );
          if (resolvedPrice.lte(created.amount))
            return {
              bid: created,
              price: created.amount,
              outbidUserId: previousHighestBid?.bidderId,
            };

          const automaticBid = await transaction.bid.create({
            data: {
              auctionId,
              bidderId: winner.bidderId,
              amount: resolvedPrice,
            },
          });
          await transaction.auction.update({
            where: { id: auctionId },
            data: { currentPrice: resolvedPrice },
          });
          return {
            bid: created,
            price: automaticBid.amount,
            outbidUserId: created.bidderId,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
      const io = request.app.get('io') as Server | undefined;
      io?.to(`auction:${auctionId}`).emit('auction:bid', {
        auctionId,
        amount: outcome.price.toString(),
      });
      if (outcome.outbidUserId && outcome.outbidUserId !== request.auth!.userId)
        await notify(
          outcome.outbidUserId,
          'OUTBID',
          'You have been outbid',
          'Another bidder placed a higher bid. Review the auction to bid again.',
          io,
        );
      return response
        .status(201)
        .json({ bid: outcome.bid, currentPrice: outcome.price });
    } catch (error) {
      return response.status(409).json({ message: (error as Error).message });
    }
  },
);
