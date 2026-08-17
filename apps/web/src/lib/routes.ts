/**
 * Every page address used by the frontend is defined in one place.
 * Auctra uses hash routing so it works without a server-side router.
 */
export type AdminPage = 'home' | 'finalize' | 'review' | 'schedule' | 'live';
export type UserRole = 'BUYER' | 'SELLER' | 'ADMIN';

export function readCurrentRoute() {
  return window.location.hash.slice(1) || '/';
}

export function defaultRouteForRole(role: UserRole) {
  if (role === 'ADMIN') return '/admin';
  if (role === 'SELLER') return '/seller';
  return '/';
}

export function getAdminRoute(
  path: string,
): { page: AdminPage; auctionId?: string } | null {
  if (path === '/admin') return { page: 'home' };
  if (path === '/admin/finalize') return { page: 'finalize' };
  if (path === '/admin/review') return { page: 'review' };
  if (path === '/admin/schedule') return { page: 'schedule' };
  if (path.startsWith('/admin/live/'))
    return { page: 'live', auctionId: path.split('/').pop() };
  return null;
}
