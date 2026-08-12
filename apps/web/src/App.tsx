import { FormEvent, type ReactNode, useEffect, useState } from 'react';

import { AdminDashboard } from './AdminDashboard';
import { AppShell } from './AppShell';
import { AuctionDashboard } from './AuctionDashboard';
import { BuyerOrders } from './BuyerOrders';
import { Marketplace } from './Marketplace';
import { NotificationsPage } from './NotificationsPage';

type Session = { user: { displayName: string; email: string; role: string }; accessToken: string };
const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const currentPath = () => window.location.hash.slice(1) || '/';

export function App() {
  const [path, setPath] = useState(currentPath);
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>(currentPath() === '/register' ? 'register' : 'login');
  const [message, setMessage] = useState('');
  const navigate = (next: string) => { window.location.hash = next; };
  useEffect(() => { const update = () => setPath(currentPath()); window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  useEffect(() => { if (path === '/login') setMode('login'); if (path === '/register') setMode('register'); }, [path]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const response = await fetch(`${apiUrl}${mode === 'login' ? '/auth/login' : '/auth/register'}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!response.ok) return setMessage(result.message ?? 'Something went wrong.');
      setSession(result);
      navigate(result.user.role === 'SELLER' ? '/seller' : result.user.role === 'ADMIN' ? '/admin' : '/');
    } catch { setMessage('Cannot reach the API. Confirm that the backend is running on port 3001.'); }
  }

  async function logout() {
    await fetch(`${apiUrl}/auth/logout`, { method: 'POST', credentials: 'include' });
    setSession(null);
    navigate('/');
  }

  const protectedPage = (content: ReactNode) => session ? content : <section className="mx-auto max-w-xl px-6 py-20 text-center"><h1 className="text-3xl font-bold">Sign in required</h1><p className="mt-3 text-slate-400">This page is available only to a signed-in Auctra user.</p><button onClick={() => navigate('/login')} className="mt-6 rounded bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Sign in</button></section>;
  let content: ReactNode;
  if (path === '/') content = <Marketplace accessToken={session?.accessToken} showOrders={false} />;
  else if (path === '/buyer/orders') content = protectedPage(session?.user.role === 'BUYER' ? <section className="mx-auto max-w-6xl px-6 py-12"><BuyerOrders accessToken={session.accessToken} /></section> : <p className="p-10 text-center text-slate-400">This page is for buyer accounts.</p>);
  else if (path === '/seller') content = protectedPage(session?.user.role === 'SELLER' ? <section className="mx-auto max-w-2xl px-6 py-12"><AuctionDashboard accessToken={session.accessToken} /></section> : <p className="p-10 text-center text-slate-400">This page is for seller accounts.</p>);
  else if (path === '/admin' || path === '/admin/finalize' || path === '/admin/review' || path === '/admin/schedule' || path.startsWith('/admin/live/')) {
    const adminPage = path === '/admin/finalize' ? 'finalize' : path === '/admin/review' ? 'review' : path === '/admin/schedule' ? 'schedule' : path.startsWith('/admin/live/') ? 'live' : 'home';
    const auctionId = path.startsWith('/admin/live/') ? path.split('/').pop() : undefined;
    content = protectedPage(session?.user.role === 'ADMIN' ? <AdminDashboard accessToken={session.accessToken} page={adminPage} auctionId={auctionId} onNavigate={navigate} /> : <p className="p-10 text-center text-slate-400">This page is for admin accounts.</p>);
  }
  else if (path === '/notifications') content = protectedPage(<NotificationsPage accessToken={session!.accessToken} />);
  else content = <section className="p-16 text-center"><h1 className="text-3xl font-bold">Page not found</h1><button onClick={() => navigate('/')} className="mt-5 text-cyan-400">Browse auctions</button></section>;

  if (path === '/login' || path === '/register') return <main className="min-h-screen bg-[#f8f4ed] px-6 py-8 text-[#25352c] sm:py-12"><div className="mx-auto grid min-h-[760px] max-w-6xl overflow-hidden rounded-[2rem] border border-[#e3d6c4] bg-[#fffdf9] shadow-2xl lg:grid-cols-2"><section className="hidden flex-col justify-between bg-[#294c3c] p-12 text-[#fffaf2] lg:flex"><button onClick={() => navigate('/')} className="flex items-center gap-3 self-start text-left"><img src="/auctra-mark.svg" alt="Auctra" className="h-12 w-12 rounded-xl" /><span className="font-serif text-4xl font-black">Auctra.</span></button><div><p className="text-sm font-bold tracking-[0.2em] text-[#f3cf92]">THE ART OF THE AUCTION</p><h1 className="mt-5 max-w-md font-serif text-6xl font-black leading-[.95]">Every remarkable object deserves its next chapter.</h1><p className="mt-7 max-w-sm text-lg leading-8 text-[#d8e1d8]">Buy and sell exceptional pieces through a fair, real-time auction experience.</p></div><p className="text-sm text-[#c9d5ca]">Verified sellers · Private maximums · Secure delivery</p></section><section className="flex items-center justify-center p-7 sm:p-12"><div className="w-full max-w-md"><button onClick={() => navigate('/')} className="rounded-full border border-[#d7c9b8] bg-[#fffdf9] px-4 py-2 text-sm font-bold text-[#4c6255] shadow-sm transition hover:bg-[#f6ead7]">← Browse auctions</button><div className="mt-9"><p className="text-sm font-bold tracking-[0.18em] text-[#b0643f]">AUCTRA ACCOUNT</p><h1 className="mt-3 font-serif text-5xl font-black text-[#25352c]">{mode === 'register' ? 'Create your account' : 'Welcome back'}</h1><p className="mt-3 text-[#766857]">{mode === 'register' ? 'Start buying or selling remarkable lots.' : 'Sign in to continue your auction journey.'}</p></div><form className="mt-9 space-y-5" onSubmit={submit}>{mode === 'register' && <><input name="displayName" required minLength={2} placeholder="Display name" className="w-full rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-4 text-[#25352c] outline-none focus:border-[#b0643f]" /><select name="role" className="w-full rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-4 text-[#25352c] outline-none focus:border-[#b0643f]"><option value="BUYER">I want to buy</option><option value="SELLER">I want to sell</option></select></>}<input name="email" required type="email" placeholder="Email address" className="w-full rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-4 text-[#25352c] outline-none focus:border-[#b0643f]" /><input name="password" required minLength={8} type="password" placeholder="Password (at least 8 characters)" className="w-full rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-4 text-[#25352c] outline-none focus:border-[#b0643f]" /><button className="w-full rounded-xl bg-[#c36b45] p-4 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#a95334]">{mode === 'register' ? 'Create my account' : 'Sign in securely'}</button></form>{message && <p className="mt-5 rounded-xl bg-[#f8e4d9] p-4 text-sm text-[#924427]">{message}</p>}<p className="mt-8 text-sm text-[#766857]">{mode === 'register' ? 'Already have an account?' : 'New to Auctra?'} <button className="font-bold text-[#b0643f] underline underline-offset-4" onClick={() => navigate(mode === 'register' ? '/login' : '/register')}>{mode === 'register' ? 'Sign in' : 'Create an account'}</button></p></div></section></div></main>;
  return <AppShell session={session} onNavigate={navigate} onLogout={() => void logout()}>{content}</AppShell>;
}
