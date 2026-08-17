import { createHash, randomUUID } from 'node:crypto';

import type { RoleName } from '@prisma/client';
import jwt from 'jsonwebtoken';

type TokenPayload = {
  sub: string;
  role: RoleName;
  type: 'access' | 'refresh';
  jti?: string;
};

function secret(name: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET') {
  const value = process.env[name];
  if (!value || value.includes('replace-with'))
    throw new Error(`${name} must be set before using authentication.`);
  return value;
}

export const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export function createAccessToken(user: { id: string; role: RoleName }) {
  return jwt.sign(
    { sub: user.id, role: user.role, type: 'access' },
    secret('JWT_ACCESS_SECRET'),
    { expiresIn: '15m' },
  );
}

export function createRefreshToken(user: { id: string; role: RoleName }) {
  const token = jwt.sign(
    { sub: user.id, role: user.role, type: 'refresh', jti: randomUUID() },
    secret('JWT_REFRESH_SECRET'),
    { expiresIn: '7d' },
  );
  return { token, tokenHash: hashToken(token) };
}

export function verifyAccessToken(token: string) {
  const payload = jwt.verify(
    token,
    secret('JWT_ACCESS_SECRET'),
  ) as TokenPayload;
  if (payload.type !== 'access') throw new Error('Invalid access token.');
  return payload;
}

export function verifyRefreshToken(token: string) {
  const payload = jwt.verify(
    token,
    secret('JWT_REFRESH_SECRET'),
  ) as TokenPayload;
  if (payload.type !== 'refresh') throw new Error('Invalid refresh token.');
  return payload;
}
