import { AuctionStatus, Prisma } from '@prisma/client';
import { Router } from 'express';
import type { Server } from 'socket.io';

import {
  requireAuthentication,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import {
  createAuctionSchema,
  reviewAuctionSchema,
  scheduleAuctionSchema,
  systemTransitionSchema,
  updateAuctionSchema,
} from './auction.schemas.js';
import { assertTransition } from './auction.workflow.js';
import { notify } from '../notifications/notification.service.js';

export const auctionRouter = Router();
const money = (value: number) => new Prisma.Decimal(value);

async function audit(
  actorId: string,
  auctionId: string,
  action: string,
  details?: Prisma.InputJsonValue,
) {
  await prisma.auditLog.create({
    data: {
      actorId,
      auctionId,
      entityType: 'Auction',
      entityId: auctionId,
      action,
      details,
    },
  });
}

auctionRouter.use(requireAuthentication);

auctionRouter.post(
  '/',
  requireRole('SELLER'),
  async (request: AuthenticatedRequest, response) => {
    const parsed = createAuctionSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({
          message: 'Invalid auction details.',
          errors: parsed.error.flatten(),
        });
    if (
      parsed.data.reservePrice &&
      parsed.data.reservePrice < parsed.data.startingPrice
    )
      return response
        .status(400)
        .json({
          message: 'Reserve price cannot be lower than the starting price.',
        });
    const auction = await prisma.auction.create({
      data: {
        ...parsed.data,
        startingPrice: money(parsed.data.startingPrice),
        currentPrice: money(parsed.data.startingPrice),
        minimumIncrement: money(parsed.data.minimumIncrement),
        reservePrice: parsed.data.reservePrice
          ? money(parsed.data.reservePrice)
          : null,
        sellerId: request.auth!.userId,
      },
    });
    await audit(request.auth!.userId, auction.id, 'AUCTION_DRAFT_CREATED');
    return response.status(201).json({ auction });
  },
);

auctionRouter.get(
  '/mine',
  requireRole('SELLER'),
  async (request: AuthenticatedRequest, response) => {
    const auctions = await prisma.auction.findMany({
      where: { sellerId: request.auth!.userId },
      orderBy: { updatedAt: 'desc' },
    });
    return response.json({ auctions });
  },
);

auctionRouter.patch(
  '/:auctionId',
  requireRole('SELLER'),
  async (request: AuthenticatedRequest, response) => {
    const auctionId = request.params.auctionId as string;
    const parsed = updateAuctionSchema.safeParse(request.body);
    if (!parsed.success)
      return response.status(400).json({ message: 'Invalid auction details.' });
    const auction = await prisma.auction.findFirst({
      where: { id: auctionId, sellerId: request.auth!.userId },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    if (!['DRAFT', 'CHANGES_REQUESTED'].includes(auction.status))
      return response
        .status(409)
        .json({ message: 'Only drafts or requested changes can be edited.' });
    const data = {
      ...parsed.data,
      ...(parsed.data.startingPrice !== undefined
        ? {
            startingPrice: money(parsed.data.startingPrice),
            currentPrice: money(parsed.data.startingPrice),
          }
        : {}),
      ...(parsed.data.reservePrice !== undefined
        ? { reservePrice: money(parsed.data.reservePrice) }
        : {}),
      ...(parsed.data.minimumIncrement !== undefined
        ? { minimumIncrement: money(parsed.data.minimumIncrement) }
        : {}),
    };
    const updated = await prisma.auction.update({
      where: { id: auction.id },
      data,
    });
    await audit(request.auth!.userId, auction.id, 'AUCTION_DRAFT_UPDATED');
    return response.json({ auction: updated });
  },
);

auctionRouter.post(
  '/:auctionId/submit',
  requireRole('SELLER'),
  async (request: AuthenticatedRequest, response) => {
    const auctionId = request.params.auctionId as string;
    const auction = await prisma.auction.findFirst({
      where: { id: auctionId, sellerId: request.auth!.userId },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    try {
      assertTransition(auction.status, AuctionStatus.PENDING_REVIEW);
    } catch (error) {
      return response.status(409).json({ message: (error as Error).message });
    }
    const updated = await prisma.auction.update({
      where: { id: auction.id },
      data: { status: 'PENDING_REVIEW', reviewNote: null },
    });
    await audit(
      request.auth!.userId,
      auction.id,
      'AUCTION_SUBMITTED_FOR_REVIEW',
    );
    return response.json({ auction: updated });
  },
);

auctionRouter.get(
  '/admin/pending',
  requireRole('ADMIN'),
  async (_request, response) => {
    const auctions = await prisma.auction.findMany({
      where: { status: 'PENDING_REVIEW' },
      include: { seller: { select: { displayName: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return response.json({ auctions });
  },
);

auctionRouter.get(
  '/admin/approved',
  requireRole('ADMIN'),
  async (_request, response) => {
    const auctions = await prisma.auction.findMany({
      where: { status: 'APPROVED' },
      include: { seller: { select: { displayName: true, email: true } } },
      orderBy: { updatedAt: 'asc' },
    });
    return response.json({ auctions });
  },
);

auctionRouter.post(
  '/admin/:auctionId/review',
  requireRole('ADMIN'),
  async (request: AuthenticatedRequest, response) => {
    const auctionId = request.params.auctionId as string;
    const parsed = reviewAuctionSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({ message: 'A review decision and note are required.' });
    const auction = await prisma.auction.findUnique({
      where: { id: auctionId },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    try {
      assertTransition(auction.status, parsed.data.decision);
    } catch (error) {
      return response.status(409).json({ message: (error as Error).message });
    }
    const updated = await prisma.auction.update({
      where: { id: auction.id },
      data: { status: parsed.data.decision, reviewNote: parsed.data.note },
    });
    await audit(
      request.auth!.userId,
      auction.id,
      `AUCTION_REVIEWED_${parsed.data.decision}`,
      { note: parsed.data.note },
    );
    const io = request.app.get('io') as Server | undefined;
    await notify(
      auction.sellerId,
      'AUCTION_UPDATE',
      parsed.data.decision === 'APPROVED'
        ? 'Auction approved'
        : 'Changes requested',
      parsed.data.decision === 'APPROVED'
        ? `Your auction “${auction.title}” was approved.`
        : `An admin requested changes to “${auction.title}”: ${parsed.data.note}`,
      io,
    );
    return response.json({ auction: updated });
  },
);

auctionRouter.post(
  '/admin/:auctionId/schedule',
  requireRole('ADMIN'),
  async (request: AuthenticatedRequest, response) => {
    const auctionId = request.params.auctionId as string;
    const parsed = scheduleAuctionSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({ message: 'Invalid schedule.', errors: parsed.error.flatten() });
    const auction = await prisma.auction.findUnique({
      where: { id: auctionId },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    try {
      assertTransition(auction.status, AuctionStatus.SCHEDULED);
    } catch (error) {
      return response.status(409).json({ message: (error as Error).message });
    }
    const updated = await prisma.auction.update({
      where: { id: auction.id },
      data: {
        status: 'SCHEDULED',
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
      },
    });
    await audit(request.auth!.userId, auction.id, 'AUCTION_SCHEDULED', {
      startsAt: parsed.data.startsAt.toISOString(),
      endsAt: parsed.data.endsAt.toISOString(),
    });
    await notify(
      auction.sellerId,
      'AUCTION_UPDATE',
      'Auction scheduled',
      `Your auction “${auction.title}” is scheduled for ${parsed.data.startsAt.toLocaleString()}.`,
      request.app.get('io') as Server | undefined,
    );
    return response.json({ auction: updated });
  },
);

auctionRouter.post(
  '/admin/:auctionId/transition',
  requireRole('ADMIN'),
  async (request: AuthenticatedRequest, response) => {
    const auctionId = request.params.auctionId as string;
    const parsed = systemTransitionSchema.safeParse(request.body);
    if (!parsed.success)
      return response.status(400).json({ message: 'Invalid target status.' });
    const auction = await prisma.auction.findUnique({
      where: { id: auctionId },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    try {
      assertTransition(auction.status, parsed.data.status);
    } catch (error) {
      return response.status(409).json({ message: (error as Error).message });
    }
    const updated = await prisma.auction.update({
      where: { id: auction.id },
      data: { status: parsed.data.status },
    });
    await audit(
      request.auth!.userId,
      auction.id,
      `AUCTION_STATUS_CHANGED_TO_${parsed.data.status}`,
    );
    return response.json({ auction: updated });
  },
);
