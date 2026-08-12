import { FormEvent, useState } from 'react';

import { AuctionDashboard } from './AuctionDashboard';
import { AdminDashboard } from './AdminDashboard';
import { Marketplace } from './Marketplace';
import { NotificationPanel } from './NotificationPanel';

type Session = { user: { displayName: string; email: string; role: string }; accessToken: string };
const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export function App() {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [view, setView] = useState<'marketplace' | 'auth'>('marketplace');
  const [message, setMessage] = useState('');
  const [session, setSession] = useState<Session | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
    try {
      const response = await fetch(`${apiUrl}${endpoint}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!response.ok) return setMessage(result.message ?? 'Something went wrong.');
      setSession(result);
      setMessage('You are signed in. Your protected dashboard will grow in later stages.');
    } catch {
      setMessage('Cannot reach the API. Confirm that the backend is running on port 3001.');
    }
  }

  if (session?.user.role === 'BUYER') return <Marketplace onSignIn={() => setView('auth')} accessToken={session.accessToken} userLabel={`${session.user.displayName} (${session.user.email})`} />;
  if (session) return <main className="min-h-screen bg-slate-950 px-6 py-24 text-slate-100"><section className="mx-auto max-w-2xl rounded-2xl border border-slate-700 p-8"><div className="flex items-center justify-between"><p className="text-cyan-400">SIGNED IN AS {session.user.role}</p><NotificationPanel accessToken={session.accessToken} /></div><h1 className="mt-2 text-4xl font-bold">Welcome, {session.user.displayName}</h1><p className="mt-4 text-slate-300">{session.user.email}</p>{session.user.role === 'SELLER' ? <AuctionDashboard accessToken={session.accessToken} /> : <AdminDashboard accessToken={session.accessToken} />}</section></main>;

  if (view === 'marketplace') return <Marketplace onSignIn={() => setView('auth')} />;

  return <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100"><section className="mx-auto max-w-md rounded-2xl border border-slate-700 p-8"><button onClick={() => setView('marketplace')} className="text-sm text-cyan-400">← Browse auctions</button><p className="mt-5 text-sm font-semibold tracking-[0.2em] text-cyan-400">AUCTRA ACCOUNT</p><h1 className="mt-2 text-3xl font-bold">{mode === 'register' ? 'Create your account' : 'Welcome back'}</h1><form className="mt-8 space-y-4" onSubmit={submit}>{mode === 'register' && <><input name="displayName" required minLength={2} placeholder="Display name" className="w-full rounded bg-slate-800 p-3" /><select name="role" className="w-full rounded bg-slate-800 p-3"><option value="BUYER">Buyer</option><option value="SELLER">Seller</option></select></>}<input name="email" required type="email" placeholder="Email address" className="w-full rounded bg-slate-800 p-3" /><input name="password" required minLength={8} type="password" placeholder="Password (at least 8 characters)" className="w-full rounded bg-slate-800 p-3" /><button className="w-full rounded bg-cyan-500 p-3 font-semibold text-slate-950">{mode === 'register' ? 'Create account' : 'Sign in'}</button></form>{message && <p className="mt-4 text-sm text-slate-300">{message}</p>}<button className="mt-6 text-sm text-cyan-400" onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setMessage(''); }}>{mode === 'register' ? 'Already have an account? Sign in' : 'Need an account? Register'}</button></section></main>;
}
