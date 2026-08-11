import { PrismaClient } from '@prisma/client';

/**
 * A single Prisma client is shared by the API process. Creating one client per
 * request would create unnecessary database connections.
 */
export const prisma = new PrismaClient();
