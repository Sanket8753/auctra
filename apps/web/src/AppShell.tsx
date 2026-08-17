import type { ReactNode } from 'react';
import { useState } from 'react';

type Session = {
  user: { displayName: string; email: string; role: string };
  accessToken: string;
};
const navButton =
  'rounded-full border border-[#d7c9b8] bg-[#fffdf9] px-4 py-2.5 font-semibold text-[#25352c] shadow-sm transition hover:-translate-y-0.5 hover:border-[#b8874c] hover:bg-[#f6ead7]';

export function AppShell({
  session,
  onNavigate,
  onLogout,
  children,
}: {
  session: Session | null;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const workspace =
    session?.user.role === 'SELLER'
      ? { path: '/seller', label: 'Manage sales' }
      : null;
  const homePath =
    session?.user.role === 'ADMIN'
      ? '/admin'
      : session?.user.role === 'SELLER'
        ? '/seller'
        : '/';
  const [profileOpen, setProfileOpen] = useState(false);
  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#25352c]">
      <header className="sticky top-0 z-20 border-b border-[#e5dacb] bg-[#fffdf9]/95 px-5 py-4 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => onNavigate(homePath)}
            aria-label="Go to your Auctra dashboard"
            title="Go to your Auctra dashboard"
            className="flex items-center gap-3 rounded-xl pr-2 text-left transition hover:opacity-80"
          >
            <img
              src="/auctra-mark.svg"
              alt=""
              className="h-10 w-10 rounded-xl shadow-sm"
            />
            <span className="font-serif text-3xl font-black tracking-tight text-[#294c3c]">
              Auctra<span className="text-[#c36b45]">.</span>
            </span>
          </button>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            {session?.user.role === 'BUYER' && (
              <button
                onClick={() => onNavigate('/buyer/orders')}
                className={navButton}
              >
                My orders
              </button>
            )}
            {workspace && (
              <button
                onClick={() => onNavigate(workspace.path)}
                className={navButton}
              >
                {workspace.label}
              </button>
            )}
            {session?.user.role === 'ADMIN' && (
              <>
                <button
                  onClick={() => onNavigate('/admin/finalize')}
                  className={navButton}
                >
                  Close outcomes
                </button>
                <button
                  onClick={() => onNavigate('/admin/review')}
                  className={navButton}
                >
                  Review queue
                </button>
                <button
                  onClick={() => onNavigate('/admin/schedule')}
                  className={navButton}
                >
                  Schedule queue
                </button>
              </>
            )}
            {session && (
              <button
                onClick={() => onNavigate('/notifications')}
                className={navButton}
              >
                All alerts
              </button>
            )}
            {session ? (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="rounded-full bg-[#294c3c] px-4 py-2.5 font-semibold text-[#fffaf2] transition hover:bg-[#1d382c]"
                >
                  {session.user.displayName} ▾
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-[#e3d6c4] bg-[#fffdf9] py-2 shadow-xl">
                    <p className="border-b border-[#ecdfd0] px-4 pb-2 text-xs text-[#766857]">
                      {session.user.email}
                    </p>
                    <button
                      onClick={onLogout}
                      className="mt-1 w-full px-4 py-3 text-left font-semibold text-[#a95334] transition hover:bg-[#f8e4d9]"
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => onNavigate('/login')}
                className="rounded-full bg-[#c36b45] px-5 py-2.5 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#a95334]"
              >
                Sign in
              </button>
            )}
          </nav>
        </div>
      </header>
      {children}
    </main>
  );
}
