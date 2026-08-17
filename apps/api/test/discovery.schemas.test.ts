import { describe, expect, it } from 'vitest';
import { discoveryQuerySchema } from '../src/auctions/discovery.schemas.js';

describe('auction discovery query validation', () => {
  it('uses safe paging defaults', () =>
    expect(discoveryQuerySchema.parse({})).toMatchObject({
      page: 1,
      pageSize: 12,
      sort: 'newest',
    }));
  it('rejects oversized page sizes', () =>
    expect(discoveryQuerySchema.safeParse({ pageSize: 25 }).success).toBe(
      false,
    ));
});
