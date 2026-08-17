import { type FormEvent, type ReactNode, useEffect, useState } from 'react';

import { AdminDashboard } from './features/admin/AdminDashboard';
import { Marketplace } from './features/marketplace/Marketplace';
import { BuyerOrders } from './features/orders/BuyerOrders';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { SellerDashboard } from './features/seller/SellerDashboard';
import { AppShell } from './AppShell';
import { RoleRequired, SignInRequired } from './components/PageAccess';
import { AuthPage, type AuthMode } from './features/auth/AuthPage';
import { apiUrl, type Session } from './lib/auth';
import {
  defaultRouteForRole,
  getAdminRoute,
  readCurrentRoute,
} from './lib/routes';

/**
 * App only coordinates navigation and the signed-in session.
 * Feature screens own their own UI and feature-specific API calls.
 */
export function App() {
  const [path, setPath] = useState(readCurrentRoute);
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<AuthMode>(
    readCurrentRoute() === '/register' ? 'register' : 'login',
  );
  const [message, setMessage] = useState('');

  const navigate = (next: string) => {
    window.location.hash = next;
  };

  useEffect(() => {
    const updateRoute = () => setPath(readCurrentRoute());
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, []);

  useEffect(() => {
    if (path === '/login') setMode('login');
    if (path === '/register') setMode('register');
  }, [path]);

  async function submitAuthentication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';

    try {
      const response = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok)
        return setMessage(result.message ?? 'Something went wrong.');

      setSession(result);
      navigate(defaultRouteForRole(result.user.role));
    } catch {
      setMessage(
        'Cannot reach the API. Confirm that the backend is running on port 3001.',
      );
    }
  }

  async function logout() {
    await fetch(`${apiUrl}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    setSession(null);
    navigate('/');
  }

  function signedIn(content: ReactNode) {
    return session ? (
      content
    ) : (
      <SignInRequired onSignIn={() => navigate('/login')} />
    );
  }

  function renderPage() {
    const adminRoute = getAdminRoute(path);

    if (path === '/')
      return (
        <Marketplace accessToken={session?.accessToken} showOrders={false} />
      );
    if (path === '/buyer/orders')
      return signedIn(
        <RoleRequired currentRole={session?.user.role} allowed="BUYER">
          <section className="mx-auto max-w-6xl px-6 py-12">
            <BuyerOrders accessToken={session!.accessToken} />
          </section>
        </RoleRequired>,
      );
    if (path === '/seller')
      return signedIn(
        <RoleRequired currentRole={session?.user.role} allowed="SELLER">
          <section className="mx-auto max-w-2xl px-6 py-12">
            <SellerDashboard accessToken={session!.accessToken} />
          </section>
        </RoleRequired>,
      );
    if (path === '/notifications')
      return signedIn(<NotificationsPage accessToken={session!.accessToken} />);
    if (adminRoute)
      return signedIn(
        <RoleRequired currentRole={session?.user.role} allowed="ADMIN">
          <AdminDashboard
            accessToken={session!.accessToken}
            page={adminRoute.page}
            auctionId={adminRoute.auctionId}
            onNavigate={navigate}
          />
        </RoleRequired>,
      );

    return (
      <section className="p-16 text-center">
        <h1 className="font-serif text-3xl font-bold">Page not found</h1>
        <button
          onClick={() => navigate('/')}
          className="mt-5 font-bold text-[#b0643f]"
        >
          Browse auctions
        </button>
      </section>
    );
  }

  if (path === '/login' || path === '/register') {
    return (
      <AuthPage
        mode={mode}
        message={message}
        onSubmit={submitAuthentication}
        onNavigate={navigate}
      />
    );
  }

  return (
    <AppShell
      session={session}
      onNavigate={navigate}
      onLogout={() => void logout()}
    >
      {renderPage()}
    </AppShell>
  );
}
