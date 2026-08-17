import { AuctionStatus } from '@prisma/client';

const transitions: Record<AuctionStatus, AuctionStatus[]> = {
  DRAFT: ['PENDING_REVIEW', 'CANCELLED'],
  PENDING_REVIEW: ['APPROVED', 'CHANGES_REQUESTED', 'CANCELLED'],
  CHANGES_REQUESTED: ['PENDING_REVIEW', 'CANCELLED'],
  APPROVED: ['SCHEDULED', 'CANCELLED'],
  SCHEDULED: ['LIVE', 'CANCELLED'],
  LIVE: ['ENDED'],
  ENDED: ['ARCHIVED'],
  CANCELLED: ['ARCHIVED'],
  ARCHIVED: [],
};

export function canTransition(from: AuctionStatus, to: AuctionStatus) {
  return transitions[from].includes(to);
}

export function assertTransition(from: AuctionStatus, to: AuctionStatus) {
  if (!canTransition(from, to))
    throw new Error(`An auction cannot move from ${from} to ${to}.`);
}
