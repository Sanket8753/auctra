import { Router } from 'express';

import {
  requireAuthentication,
  type AuthenticatedRequest,
} from '../auth/auth.middleware.js';
import { prisma } from '../lib/prisma.js';

export const notificationRouter = Router();
notificationRouter.use(requireAuthentication);

notificationRouter.get(
  '/notifications',
  async (request: AuthenticatedRequest, response) => {
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: request.auth!.userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.notification.count({
        where: { userId: request.auth!.userId, isRead: false },
      }),
    ]);
    return response.json({ notifications, unreadCount });
  },
);

notificationRouter.patch(
  '/notifications/:notificationId/read',
  async (request: AuthenticatedRequest, response) => {
    const updated = await prisma.notification.updateMany({
      where: {
        id: request.params.notificationId as string,
        userId: request.auth!.userId,
      },
      data: { isRead: true },
    });
    if (!updated.count)
      return response.status(404).json({ message: 'Notification not found.' });
    return response.status(204).send();
  },
);

notificationRouter.patch(
  '/notifications/read-all',
  async (request: AuthenticatedRequest, response) => {
    await prisma.notification.updateMany({
      where: { userId: request.auth!.userId, isRead: false },
      data: { isRead: true },
    });
    return response.status(204).send();
  },
);
