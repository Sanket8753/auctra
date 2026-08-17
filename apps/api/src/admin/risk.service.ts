import { SellerVerificationStatus } from '@prisma/client';

import { prisma } from '../lib/prisma.js';

export type UserRiskProfile = {
  user: {
    id: string;
    displayName: string;
    email: string;
    role: string;
    createdAt: Date;
    isEmailVerified: boolean;
    sellerVerificationStatus: SellerVerificationStatus;
    suspendedAt: Date | null;
    suspensionEndsAt: Date | null;
  };
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  reasons: string[];
  verificationState: 'NOT_STARTED' | 'PARTIAL' | 'COMPLETE';
};

// This is intentionally explainable moderation, not an automatic-ban system.
// Identity documents and other full verification checks will be added later.
export async function getUserRiskProfile(
  userId: string,
): Promise<UserRiskProfile | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      _count: {
        select: {
          bids: true,
          auctions: true,
          reportsReceived: { where: { status: 'OPEN' } },
        },
      },
    },
  });
  if (!user) return null;

  const reasons: string[] = [];
  let score = 0;
  const accountAgeHours = (Date.now() - user.createdAt.getTime()) / 3_600_000;
  if (!user.isEmailVerified) {
    score += 30;
    reasons.push('Email address has not been verified.');
  }
  if (
    user.role.name === 'SELLER' &&
    user.sellerVerificationStatus !== SellerVerificationStatus.VERIFIED
  ) {
    score += 25;
    reasons.push(
      `Seller verification is ${user.sellerVerificationStatus.toLowerCase().replace('_', ' ')}.`,
    );
  }
  if (accountAgeHours < 24) {
    score += 15;
    reasons.push('Account was created less than 24 hours ago.');
  }
  if (user._count.reportsReceived > 0) {
    score += Math.min(30, user._count.reportsReceived * 10);
    reasons.push(
      `${user._count.reportsReceived} open moderation report${user._count.reportsReceived === 1 ? '' : 's'} exist.`,
    );
  }
  if (
    user.suspendedAt &&
    (!user.suspensionEndsAt || user.suspensionEndsAt > new Date())
  ) {
    score = 100;
    reasons.push('Account is currently suspended.');
  }
  if (!reasons.length)
    reasons.push(
      'No current risk signals were found in the available profile data.',
    );

  const verificationState =
    user.isEmailVerified &&
    (user.role.name !== 'SELLER' ||
      user.sellerVerificationStatus === SellerVerificationStatus.VERIFIED)
      ? 'COMPLETE'
      : user.isEmailVerified ||
          user.sellerVerificationStatus !==
            SellerVerificationStatus.NOT_REQUESTED
        ? 'PARTIAL'
        : 'NOT_STARTED';
  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      email: user.email,
      role: user.role.name,
      createdAt: user.createdAt,
      isEmailVerified: user.isEmailVerified,
      sellerVerificationStatus: user.sellerVerificationStatus,
      suspendedAt: user.suspendedAt,
      suspensionEndsAt: user.suspensionEndsAt,
    },
    score,
    level: score >= 55 ? 'HIGH' : score >= 25 ? 'MEDIUM' : 'LOW',
    reasons,
    verificationState,
  };
}
