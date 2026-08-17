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

export const autoBidRouter = Router();
const schema = z.object({ maximum: z.coerce.number().positive() });

autoBidRouter.post(
  '/auctions/:auctionId/auto-bid',
  requireAuthentication,
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({ message: 'Enter a valid private maximum.' });
    const auctionId = request.params.auctionId as string;
    const auction = await prisma.auction.findUnique({
      where: { id: auctionId },
    });
    if (!auction || auction.status !== AuctionStatus.LIVE)
      return response
        .status(409)
        .json({
          message: 'Auto-bidding is available only while an auction is live.',
        });
    if (auction.sellerId === request.auth!.userId)
      return response
        .status(403)
        .json({ message: 'Sellers cannot auto-bid on their own auction.' });
    if (
      new Prisma.Decimal(parsed.data.maximum).lt(
        new Prisma.Decimal(auction.currentPrice).plus(auction.minimumIncrement),
      )
    )
      return response
        .status(400)
        .json({ message: 'Maximum must meet the next minimum bid.' });
    const result = await prisma.$transaction(
      async (transaction) => {
        await transaction.autoBid.upsert({
          where: {
            auctionId_bidderId: { auctionId, bidderId: request.auth!.userId },
          },
          update: {
            maximum: new Prisma.Decimal(parsed.data.maximum),
            isActive: true,
          },
          create: {
            auctionId,
            bidderId: request.auth!.userId,
            maximum: new Prisma.Decimal(parsed.data.maximum),
          },
        });
        const autoBids = await transaction.autoBid.findMany({
          where: { auctionId, isActive: true },
          orderBy: [{ maximum: 'desc' }, { createdAt: 'asc' }],
        });
        if (autoBids.length < 2) return null;
        const [winner, runnerUp] = autoBids;
        const nextPrice = Prisma.Decimal.min(
          winner.maximum,
          new Prisma.Decimal(runnerUp.maximum).plus(auction.minimumIncrement),
        );
        if (nextPrice.lte(auction.currentPrice)) return null;
        const bid = await transaction.bid.create({
          data: { auctionId, bidderId: winner.bidderId, amount: nextPrice },
        });
        await transaction.auction.update({
          where: { id: auctionId },
          data: { currentPrice: nextPrice },
        });
        return bid;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    if (result) {
      const io = request.app.get('io') as Server | undefined;
      io?.to(`auction:${auctionId}`).emit('auction:bid', {
        auctionId,
        amount: result.amount.toString(),
      });
    }
    return response
      .status(201)
      .json({ message: 'Private auto-bid maximum saved.' });
  },
);

autoBidRouter.delete(
  '/auctions/:auctionId/auto-bid',
  requireAuthentication,
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    await prisma.autoBid.updateMany({
      where: {
        auctionId: request.params.auctionId as string,
        bidderId: request.auth!.userId,
      },
      data: { isActive: false },
    });
    return response.status(204).send();
  },
);
