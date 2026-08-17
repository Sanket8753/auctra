import { AuctionStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { canTransition } from '../src/auctions/auction.workflow.js';

describe('auction lifecycle transitions', () => {
  it('allows a draft to be submitted for review', () =>
    expect(
      canTransition(AuctionStatus.DRAFT, AuctionStatus.PENDING_REVIEW),
    ).toBe(true));
  it('does not let a pending review auction become live', () =>
    expect(
      canTransition(AuctionStatus.PENDING_REVIEW, AuctionStatus.LIVE),
    ).toBe(false));
  it('allows an ended auction to be archived', () =>
    expect(canTransition(AuctionStatus.ENDED, AuctionStatus.ARCHIVED)).toBe(
      true,
    ));
});
