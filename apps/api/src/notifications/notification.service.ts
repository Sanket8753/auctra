import { NotificationType } from '@prisma/client';
import type { Server } from 'socket.io';

import { prisma } from '../lib/prisma.js';

export async function notify(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  io?: Server,
) {
  const notification = await prisma.notification.create({
    data: { userId, type, title, message },
  });
  io?.to(`user:${userId}`).emit('notification:new', notification);
  return notification;
}
