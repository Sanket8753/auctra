import { AuctionStatus, Prisma } from '@prisma/client';

import { prisma } from '../lib/prisma.js';

export type FinalizationResult = {
  auctionId: string;
  outcome: 'SOLD' | 'UNSOLD' | 'NOT_READY';
  orderId?: string;
};

// This is the business rule that converts a finished auction into an order.
// It is deliberately kept separate from HTTP routes so a production job worker
// can call exactly the same logic later.
export async function finalizeAuction(auctionId: string): Promise<FinalizationResult> {
  return prisma.$transaction(async (transaction) => {
    const auction = await transaction.auction.findUnique({ where: { id: auctionId } });
    if (!auction || auction.status !== AuctionStatus.LIVE || !auction.endsAt || auction.endsAt > new Date()) {
      return { auctionId, outcome: 'NOT_READY' };
    }

    const winningBid = await transaction.bid.findFirst({
      where: { auctionId },
      orderBy: [{ amount: 'desc' }, { createdAt: 'asc' }],
    });
    const reserveMet = winningBid && (!auction.reservePrice || winningBid.amount.gte(auction.reservePrice));

    if (!reserveMet || !winningBid) {
      await transaction.auction.update({ where: { id: auctionId }, data: { status: AuctionStatus.ENDED } });
      await transaction.auditLog.create({ data: { auctionId, entityType: 'Auction', entityId: auctionId, action: 'AUCTION_ENDED_UNSOLD' } });
      return { auctionId, outcome: 'UNSOLD' };
    }

    const order = await transaction.order.create({
      data: {
        auctionId,
        buyerId: winningBid.bidderId,
        sellerId: auction.sellerId,
        total: winningBid.amount,
        payment: { create: { provider: 'DEMO', amount: winningBid.amount } },
      },
    });
    await transaction.auction.update({ where: { id: auctionId }, data: { status: AuctionStatus.ENDED, winnerBidId: winningBid.id } });
    await transaction.auditLog.create({ data: { actorId: winningBid.bidderId, auctionId, entityType: 'Auction', entityId: auctionId, action: 'AUCTION_ENDED_ORDER_CREATED', details: { orderId: order.id, total: winningBid.amount.toString() } } });
    return { auctionId, outcome: 'SOLD', orderId: order.id };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function finalizeExpiredAuctions() {
  const expired = await prisma.auction.findMany({ where: { status: AuctionStatus.LIVE, endsAt: { lte: new Date() } }, select: { id: true } });
  return Promise.all(expired.map((auction) => finalizeAuction(auction.id)));
}
