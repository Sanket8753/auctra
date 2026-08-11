import { FormEvent, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export function AutoBidPanel({ auctionId, accessToken }: { auctionId: string; accessToken: string }) {
  const [message, setMessage] = useState('');
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const maximum = new FormData(event.currentTarget).get('maximum');
    const response = await fetch(`${apiUrl}/api/auctions/${auctionId}/auto-bid`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` }, body: JSON.stringify({ maximum }) });
    const result = await response.json();
    setMessage(result.message ?? 'Unable to save auto-bid.');
  }
  return <form onSubmit={save} className="mt-3 border-t border-slate-700 pt-3"><p className="mb-2 text-xs text-slate-400">Private maximum — never shown to other bidders.</p><div className="flex gap-2"><input name="maximum" required type="number" step="0.01" placeholder="Maximum bid" className="min-w-0 rounded bg-slate-800 p-2" /><button className="rounded border border-cyan-400 px-3 text-cyan-300">Set auto-bid</button></div>{message && <p className="mt-2 text-xs text-slate-300">{message}</p>}</form>;
}
