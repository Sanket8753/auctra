import { DeliveryStatus, OrderStatus, PaymentStatus } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';

import {
  requireAuthentication,
  requireRole,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import {
  finalizeAuction,
  finalizeExpiredAuctions,
} from './auction-finalization.service.js';
import { notify } from '../notifications/notification.service.js';
import type { Server } from 'socket.io';

export const orderRouter = Router();
orderRouter.use(requireAuthentication);
const shipmentSchema = z.object({
  carrier: z.string().trim().min(2).max(80),
  trackingNumber: z.string().trim().min(3).max(100),
});

orderRouter.get(
  '/orders/mine',
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const orders = await prisma.order.findMany({
      where: { buyerId: request.auth!.userId },
      include: {
        auction: { select: { title: true } },
        seller: { select: { displayName: true } },
        payment: true,
        delivery: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return response.json({ orders });
  },
);

orderRouter.get(
  '/orders/sales',
  requireRole('SELLER'),
  async (request: AuthenticatedRequest, response) => {
    const orders = await prisma.order.findMany({
      where: { sellerId: request.auth!.userId },
      include: {
        auction: { select: { title: true } },
        buyer: { select: { displayName: true, email: true } },
        payment: true,
        delivery: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return response.json({ orders });
  },
);

orderRouter.post(
  '/orders/:orderId/pay-demo',
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const order = await prisma.order.findFirst({
      where: {
        id: request.params.orderId as string,
        buyerId: request.auth!.userId,
      },
      include: { payment: true },
    });
    if (!order)
      return response.status(404).json({ message: 'Order not found.' });
    if (order.status !== OrderStatus.PENDING_PAYMENT || !order.payment)
      return response
        .status(409)
        .json({ message: 'This order cannot be paid in its current state.' });
    const updated = await prisma.$transaction(async (transaction) => {
      await transaction.payment.update({
        where: { id: order.payment!.id },
        data: {
          status: PaymentStatus.PAID,
          providerPaymentId: `demo_${order.id}`,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: request.auth!.userId,
          entityType: 'Order',
          entityId: order.id,
          auctionId: order.auctionId,
          action: 'DEMO_PAYMENT_COMPLETED',
        },
      });
      return transaction.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.PAID },
        include: {
          auction: { select: { title: true } },
          seller: { select: { displayName: true } },
          payment: true,
        },
      });
    });
    await notify(
      order.sellerId,
      'PAYMENT_UPDATE',
      'Payment received',
      `Payment was completed for “${updated.auction.title}”. You can now ship the order.`,
      request.app.get('io') as Server | undefined,
    );
    return response.json({
      order: updated,
      message: 'Demo payment completed. No real money was processed.',
    });
  },
);

orderRouter.post(
  '/orders/:orderId/ship',
  requireRole('SELLER'),
  async (request: AuthenticatedRequest, response) => {
    const parsed = shipmentSchema.safeParse(request.body);
    if (!parsed.success)
      return response
        .status(400)
        .json({ message: 'Enter a carrier and tracking number.' });
    const order = await prisma.order.findFirst({
      where: {
        id: request.params.orderId as string,
        sellerId: request.auth!.userId,
      },
    });
    if (!order)
      return response.status(404).json({ message: 'Order not found.' });
    if (order.status !== OrderStatus.PAID)
      return response
        .status(409)
        .json({ message: 'Only paid orders can be shipped.' });
    const updated = await prisma.$transaction(async (transaction) => {
      await transaction.delivery.upsert({
        where: { orderId: order.id },
        update: {
          ...parsed.data,
          status: DeliveryStatus.SHIPPED,
          shippedAt: new Date(),
        },
        create: {
          orderId: order.id,
          ...parsed.data,
          status: DeliveryStatus.SHIPPED,
          shippedAt: new Date(),
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: request.auth!.userId,
          entityType: 'Order',
          entityId: order.id,
          auctionId: order.auctionId,
          action: 'ORDER_SHIPPED',
          details: parsed.data,
        },
      });
      return transaction.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.SHIPPED },
      });
    });
    await notify(
      order.buyerId,
      'DELIVERY_UPDATE',
      'Order shipped',
      `Your order has shipped with ${parsed.data.carrier}. Tracking: ${parsed.data.trackingNumber}.`,
      request.app.get('io') as Server | undefined,
    );
    return response.json({
      order: updated,
      message: 'Order marked as shipped.',
    });
  },
);

orderRouter.post(
  '/orders/:orderId/confirm-delivery',
  requireRole('BUYER'),
  async (request: AuthenticatedRequest, response) => {
    const order = await prisma.order.findFirst({
      where: {
        id: request.params.orderId as string,
        buyerId: request.auth!.userId,
      },
      include: { delivery: true },
    });
    if (!order)
      return response.status(404).json({ message: 'Order not found.' });
    if (order.status !== OrderStatus.SHIPPED || !order.delivery)
      return response
        .status(409)
        .json({ message: 'Only shipped orders can be confirmed.' });
    const updated = await prisma.$transaction(async (transaction) => {
      await transaction.delivery.update({
        where: { id: order.delivery!.id },
        data: {
          status: DeliveryStatus.CONFIRMED,
          deliveredAt: new Date(),
          confirmedAt: new Date(),
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: request.auth!.userId,
          entityType: 'Order',
          entityId: order.id,
          auctionId: order.auctionId,
          action: 'DELIVERY_CONFIRMED_BY_BUYER',
        },
      });
      return transaction.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.DELIVERED },
      });
    });
    await notify(
      order.sellerId,
      'DELIVERY_UPDATE',
      'Delivery confirmed',
      'The buyer confirmed that the item was delivered.',
      request.app.get('io') as Server | undefined,
    );
    return response.json({
      order: updated,
      message: 'Delivery confirmed. This order is complete.',
    });
  },
);

orderRouter.post(
  '/admin/finalize-expired-auctions',
  requireRole('ADMIN'),
  async (request, response) => {
    const results = await finalizeExpiredAuctions(
      request.app.get('io') as Server | undefined,
    );
    return response.json({
      results,
      message: results.length
        ? 'Expired auctions finalised.'
        : 'No expired live auctions need finalising.',
    });
  },
);

orderRouter.post(
  '/admin/auctions/:auctionId/finalize',
  requireRole('ADMIN'),
  async (request, response) => {
    const result = await finalizeAuction(
      request.params.auctionId as string,
      request.app.get('io') as Server | undefined,
      true,
    );
    if (result.outcome === 'NOT_READY')
      return response
        .status(409)
        .json({
          result,
          message: 'This auction is not yet eligible to be closed.',
        });
    return response.json({
      result,
      message: `Auction closed: ${result.outcome.toLowerCase()}.`,
    });
  },
);
