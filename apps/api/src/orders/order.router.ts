import { OrderStatus, PaymentStatus } from '@prisma/client';
import { Router } from 'express';

import { requireAuthentication, requireRole, type AuthenticatedRequest } from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { finalizeExpiredAuctions } from './auction-finalization.service.js';

export const orderRouter = Router();
orderRouter.use(requireAuthentication);

orderRouter.get('/orders/mine', requireRole('BUYER'), async (request: AuthenticatedRequest, response) => {
  const orders = await prisma.order.findMany({
    where: { buyerId: request.auth!.userId },
    include: { auction: { select: { title: true } }, seller: { select: { displayName: true } }, payment: true },
    orderBy: { createdAt: 'desc' },
  });
  return response.json({ orders });
});

orderRouter.post('/orders/:orderId/pay-demo', requireRole('BUYER'), async (request: AuthenticatedRequest, response) => {
  const order = await prisma.order.findFirst({ where: { id: request.params.orderId as string, buyerId: request.auth!.userId }, include: { payment: true } });
  if (!order) return response.status(404).json({ message: 'Order not found.' });
  if (order.status !== OrderStatus.PENDING_PAYMENT || !order.payment) return response.status(409).json({ message: 'This order cannot be paid in its current state.' });
  const updated = await prisma.$transaction(async (transaction) => {
    await transaction.payment.update({ where: { id: order.payment!.id }, data: { status: PaymentStatus.PAID, providerPaymentId: `demo_${order.id}` } });
    return transaction.order.update({ where: { id: order.id }, data: { status: OrderStatus.PAID }, include: { auction: { select: { title: true } }, seller: { select: { displayName: true } }, payment: true } });
  });
  return response.json({ order: updated, message: 'Demo payment completed. No real money was processed.' });
});

orderRouter.post('/admin/finalize-expired-auctions', requireRole('ADMIN'), async (_request, response) => {
  const results = await finalizeExpiredAuctions();
  return response.json({ results, message: results.length ? 'Expired auctions finalised.' : 'No expired live auctions need finalising.' });
});
