import type { NextFunction, Request, Response } from 'express';
import type { RoleName } from '@prisma/client';

import { verifyAccessToken } from './auth.tokens.js';

export type AuthenticatedRequest = Request & { auth?: { userId: string; role: RoleName } };

export function requireAuthentication(request: AuthenticatedRequest, response: Response, next: NextFunction) {
  const token = request.header('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return response.status(401).json({ message: 'Authentication is required.' });
  try {
    const payload = verifyAccessToken(token);
    request.auth = { userId: payload.sub, role: payload.role };
    return next();
  } catch {
    return response.status(401).json({ message: 'Your access token is invalid or expired.' });
  }
}

export function requireRole(...roles: RoleName[]) {
  return (request: AuthenticatedRequest, response: Response, next: NextFunction) => {
    if (!request.auth) return response.status(401).json({ message: 'Authentication is required.' });
    if (!roles.includes(request.auth.role)) return response.status(403).json({ message: 'Permission denied.' });
    return next();
  };
}
