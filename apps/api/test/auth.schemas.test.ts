import { describe, expect, it } from 'vitest';

import { registerSchema } from '../src/auth/auth.schemas.js';

describe('registration validation', () => {
  it('allows a buyer registration with a secure password', () => {
    expect(
      registerSchema.safeParse({
        email: 'buyer@example.com',
        displayName: 'Auctra Buyer',
        password: 'safe-password-123',
        role: 'BUYER',
      }).success,
    ).toBe(true);
  });

  it('does not let a visitor register as an administrator', () => {
    expect(
      registerSchema.safeParse({
        email: 'admin@example.com',
        displayName: 'Admin',
        password: 'safe-password-123',
        role: 'ADMIN',
      }).success,
    ).toBe(false);
  });
});
