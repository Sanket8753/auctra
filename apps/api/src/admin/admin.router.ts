import { AuctionStatus, Prisma, RoleName } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import type { Server } from 'socket.io';

import {
  requireAuthentication,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { notify } from '../notifications/notification.service.js';
import { getUserRiskProfile } from './risk.service.js';

export const adminRouter = Router();
adminRouter.use(requireAuthentication, requireRole('ADMIN'));

const publicPerson = {
  select: {
    id: true,
    displayName: true,
    email: true,
    isEmailVerified: true,
    sellerVerificationStatus: true,
    createdAt: true,
  },
};
const reportSchema = z.object({ reason: z.string().trim().min(5).max(500) });
const suspensionSchema = z.object({
  reason: z.string().trim().min(5).max(500),
  minutes: z.number().int().min(5).max(43_200).nullable().optional(),
});

async function audit(
  actorId: string,
  entityId: string,
  action: string,
  details?: Prisma.InputJsonValue,
) {
  await prisma.auditLog.create({
    data: { actorId, entityType: 'User', entityId, action, details },
  });
}

adminRouter.get('/admin/overview', async (_request, response) => {
  const [liveAuctions, endedAuctions] = await Promise.all([
    prisma.auction.findMany({
      where: { status: AuctionStatus.LIVE },
      include: { seller: publicPerson, _count: { select: { bids: true } } },
      orderBy: { endsAt: 'asc' },
    }),
    prisma.auction.findMany({
      where: { status: AuctionStatus.ENDED },
      include: {
        seller: publicPerson,
        order: { include: { buyer: publicPerson, payment: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 12,
    }),
  ]);
  return response.json({ liveAuctions, endedAuctions });
});

adminRouter.get(
  '/admin/auctions/:auctionId/monitor',
  async (request, response) => {
    const auction = await prisma.auction.findUnique({
      where: { id: request.params.auctionId as string },
      include: {
        seller: publicPerson,
        bids: {
          include: { bidder: publicPerson },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!auction)
      return response.status(404).json({ message: 'Auction not found.' });
    const bidderIds = [...new Set(auction.bids.map((bid) => bid.bidderId))];
    const risks = await Promise.all(
      bidderIds.map((userId) => getUserRiskProfile(userId)),
    );
    return response.json({ auction, risks: risks.filter(Boolean) });
  },
);

adminRouter.get('/admin/users/:userId/risk', async (request, response) => {
  const risk = await getUserRiskProfile(request.params.userId as string);
  if (!risk) return response.status(404).json({ message: 'User not found.' });
  return response.json({ risk });
});

adminRouter.post(
  '/admin/users/:userId/report',
  async (request: AuthenticatedRequest, response) => {
    const parsed = reportSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({ message: 'Enter a report reason (at least 5 characters).' });
    const reportedUserId = request.params.userId as string;
    if (reportedUserId === request.auth!.userId)
      return response
        .status(400)
        .json({ message: 'You cannot report your own account.' });
    const target = await prisma.user.findUnique({
      where: { id: reportedUserId },
    });
    if (!target)
      return response.status(404).json({ message: 'User not found.' });
    const report = await prisma.userReport.create({
      data: {
        reporterId: request.auth!.userId,
        reportedUserId,
        reason: parsed.data.reason,
      },
    });
    await audit(request.auth!.userId, reportedUserId, 'USER_REPORTED', {
      reportId: report.id,
      reason: parsed.data.reason,
    });
    return response
      .status(201)
      .json({ report, message: 'Report recorded for human review.' });
  },
);

adminRouter.post(
  '/admin/users/:userId/suspend',
  async (request: AuthenticatedRequest, response) => {
    const parsed = suspensionSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({
          message: 'Enter a valid suspension reason and optional timeout.',
        });
    const userId = request.params.userId as string;
    if (userId === request.auth!.userId)
      return response
        .status(400)
        .json({ message: 'You cannot suspend your own account.' });
    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });
    if (!target)
      return response.status(404).json({ message: 'User not found.' });
    if (target.role.name === RoleName.ADMIN)
      return response
        .status(403)
        .json({ message: 'Administrator accounts cannot be suspended here.' });
    const suspensionEndsAt = parsed.data.minutes
      ? new Date(Date.now() + parsed.data.minutes * 60_000)
      : null;
    const user = await prisma.$transaction(async (transaction) => {
      await transaction.refreshToken.deleteMany({ where: { userId } });
      const updated = await transaction.user.update({
        where: { id: userId },
        data: {
          suspendedAt: new Date(),
          suspensionEndsAt,
          suspensionReason: parsed.data.reason,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: request.auth!.userId,
          entityType: 'User',
          entityId: userId,
          action: 'USER_SUSPENDED',
          details: {
            reason: parsed.data.reason,
            minutes: parsed.data.minutes ?? null,
          },
        },
      });
      return updated;
    });
    await notify(
      userId,
      'SYSTEM',
      'Account access restricted',
      suspensionEndsAt
        ? `Your account is restricted until ${suspensionEndsAt.toLocaleString()}. Reason: ${parsed.data.reason}`
        : `Your account is suspended. Reason: ${parsed.data.reason}`,
      request.app.get('io') as Server | undefined,
    );
    return response.json({
      user,
      message: suspensionEndsAt
        ? 'Timed restriction applied.'
        : 'Account suspended.',
    });
  },
);

adminRouter.post(
  '/admin/users/:userId/restore',
  async (request: AuthenticatedRequest, response) => {
    const userId = request.params.userId as string;
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target)
      return response.status(404).json({ message: 'User not found.' });
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        suspendedAt: null,
        suspensionEndsAt: null,
        suspensionReason: null,
      },
    });
    await audit(request.auth!.userId, userId, 'USER_ACCESS_RESTORED');
    await notify(
      userId,
      'SYSTEM',
      'Account access restored',
      'An administrator restored access to your account.',
      request.app.get('io') as Server | undefined,
    );
    return response.json({ user, message: 'Account access restored.' });
  },
);
