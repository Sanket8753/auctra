import { AuctionStatus, Prisma } from '@prisma/client';
import { Router } from 'express';

import {
  requireAuthentication,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { discoveryQuerySchema } from './discovery.schemas.js';

export const discoveryRouter = Router();
const publicStatuses: AuctionStatus[] = ['SCHEDULED', 'LIVE'];

discoveryRouter.get('/auctions', async (request, response) => {
  const parsed = discoveryQuerySchema.safeParse(request.query);
  if (!parsed.success)
    return response.status(400).json({ message: 'Invalid search options.' });
  const { page, pageSize, query, category, minPrice, maxPrice, status, sort } =
    parsed.data;
  const where: Prisma.AuctionWhereInput = {
    status: status ?? { in: publicStatuses },
    ...(query
      ? {
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(category
      ? { category: { equals: category, mode: 'insensitive' } }
      : {}),
    ...(minPrice !== undefined || maxPrice !== undefined
      ? {
          currentPrice: {
            ...(minPrice !== undefined ? { gte: minPrice } : {}),
            ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
          },
        }
      : {}),
  };
  const orderBy: Prisma.AuctionOrderByWithRelationInput =
    sort === 'endingSoon'
      ? { endsAt: 'asc' }
      : sort === 'priceLow'
        ? { currentPrice: 'asc' }
        : sort === 'priceHigh'
          ? { currentPrice: 'desc' }
          : { createdAt: 'desc' };
  const [auctions, total] = await prisma.$transaction([
    prisma.auction.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        images: { orderBy: { position: 'asc' }, take: 1 },
        seller: { select: { displayName: true } },
      },
    }),
    prisma.auction.count({ where }),
  ]);
  return response.json({
    auctions,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
});

discoveryRouter.get('/auctions/:auctionId', async (request, response) => {
  const auction = await prisma.auction.findFirst({
    where: {
      id: request.params.auctionId as string,
      status: { in: publicStatuses },
    },
    include: {
      images: { orderBy: { position: 'asc' } },
      seller: { select: { displayName: true } },
    },
  });
  if (!auction)
    return response.status(404).json({ message: 'Auction not found.' });
  return response.json({ auction });
});

discoveryRouter.get('/categories', async (_request, response) => {
  const groups = await prisma.auction.groupBy({
    by: ['category'],
    where: { status: { in: publicStatuses } },
    _count: { _all: true },
    orderBy: { category: 'asc' },
  });
  return response.json({
    categories: groups.map((group) => ({
      name: group.category,
      count: group._count._all,
    })),
  });
});

discoveryRouter.get(
  '/watchlist',
  requireAuthentication,
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const entries = await prisma.watchlist.findMany({
      where: { userId: request.auth!.userId },
      include: {
        auction: {
          include: {
            images: { take: 1 },
            seller: { select: { displayName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return response.json({ auctions: entries.map((entry) => entry.auction) });
  },
);

discoveryRouter.post(
  '/auctions/:auctionId/watchlist',
  requireAuthentication,
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const auctionId = request.params.auctionId as string;
    const auction = await prisma.auction.findFirst({
      where: { id: auctionId, status: { in: publicStatuses } },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    await prisma.watchlist.upsert({
      where: { userId_auctionId: { userId: request.auth!.userId, auctionId } },
      update: {},
      create: { userId: request.auth!.userId, auctionId },
    });
    return response
      .status(201)
      .json({ message: 'Auction saved to watchlist.' });
  },
);

discoveryRouter.delete(
  '/auctions/:auctionId/watchlist',
  requireAuthentication,
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    await prisma.watchlist.deleteMany({
      where: {
        userId: request.auth!.userId,
        auctionId: request.params.auctionId as string,
      },
    });
    return response.status(204).send();
  },
);
