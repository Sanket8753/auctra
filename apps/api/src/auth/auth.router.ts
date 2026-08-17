import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { Router } from 'express';
import { Prisma, RoleName } from '@prisma/client';

import { prisma } from '../lib/prisma.js';
import {
  requireAuthentication,
  type AuthenticatedRequest,
} from './auth.middleware.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import {
  createAccessToken,
  createRefreshToken,
  hashToken,
  verifyRefreshToken,
} from './auth.tokens.js';

export const authRouter = Router();
const cookieName = 'auctra_refresh_token';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/auth',
  maxAge: 604800000,
};

type PublicUserSource = {
  id: string;
  email: string;
  displayName: string;
  role: { name: RoleName };
};
const publicUser = (user: PublicUserSource) => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
  role: user.role.name,
});
const hasActiveSuspension = (user: {
  suspendedAt: Date | null;
  suspensionEndsAt: Date | null;
}) =>
  Boolean(
    user.suspendedAt &&
    (!user.suspensionEndsAt || user.suspensionEndsAt > new Date()),
  );

async function createSession(
  response: Response,
  user: Pick<PublicUserSource, 'id' | 'role'>,
) {
  const accessToken = createAccessToken({ id: user.id, role: user.role.name });
  const refresh = createRefreshToken({ id: user.id, role: user.role.name });
  await prisma.refreshToken.create({
    data: {
      tokenHash: refresh.tokenHash,
      userId: user.id,
      expiresAt: new Date(Date.now() + cookieOptions.maxAge),
    },
  });
  response.cookie(cookieName, refresh.token, cookieOptions);
  return accessToken;
}

authRouter.post('/register', async (request: Request, response: Response) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success)
    return response
      .status(400)
      .json({
        message: 'Invalid registration details.',
        errors: parsed.error.flatten(),
      });
  try {
    const role = await prisma.role.findUniqueOrThrow({
      where: { name: parsed.data.role },
    });
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email,
        displayName: parsed.data.displayName,
        passwordHash: await bcrypt.hash(parsed.data.password, 12),
        roleId: role.id,
      },
      include: { role: true },
    });
    return response
      .status(201)
      .json({
        user: publicUser(user),
        accessToken: await createSession(response, user),
      });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    )
      return response
        .status(409)
        .json({ message: 'An account with this email already exists.' });
    return response
      .status(500)
      .json({ message: 'Unable to create your account.' });
  }
});

authRouter.post('/login', async (request: Request, response: Response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success)
    return response.status(400).json({ message: 'Invalid login details.' });
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    include: { role: true },
  });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash)))
    return response
      .status(401)
      .json({ message: 'Incorrect email or password.' });
  if (hasActiveSuspension(user))
    return response
      .status(403)
      .json({
        message: user.suspensionEndsAt
          ? 'This account is temporarily restricted.'
          : 'This account is suspended.',
      });
  return response.json({
    user: publicUser(user),
    accessToken: await createSession(response, user),
  });
});

authRouter.post('/refresh', async (request: Request, response: Response) => {
  const token = request.cookies[cookieName] as string | undefined;
  if (!token)
    return response.status(401).json({ message: 'Refresh token is required.' });
  try {
    const payload = verifyRefreshToken(token);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { include: { role: true } } },
    });
    if (
      !stored ||
      stored.expiresAt < new Date() ||
      stored.userId !== payload.sub
    )
      throw new Error('Invalid session');
    if (hasActiveSuspension(stored.user)) throw new Error('Suspended account');
    await prisma.refreshToken.delete({ where: { id: stored.id } });
    return response.json({
      user: publicUser(stored.user),
      accessToken: await createSession(response, stored.user),
    });
  } catch {
    response.clearCookie(cookieName, cookieOptions);
    return response
      .status(401)
      .json({ message: 'Your session has expired. Please log in again.' });
  }
});

authRouter.post('/logout', async (request: Request, response: Response) => {
  const token = request.cookies[cookieName] as string | undefined;
  if (token)
    await prisma.refreshToken.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  response.clearCookie(cookieName, cookieOptions);
  return response.status(204).send();
});

authRouter.get(
  '/me',
  requireAuthentication,
  async (request: AuthenticatedRequest, response: Response) => {
    const user = await prisma.user.findUnique({
      where: { id: request.auth!.userId },
      include: { role: true },
    });
    if (!user) return response.status(404).json({ message: 'User not found.' });
    return response.json({ user: publicUser(user) });
  },
);
