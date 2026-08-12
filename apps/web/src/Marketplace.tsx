import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { AutoBidPanel } from './AutoBidPanel';
import { BidPanel } from './BidPanel';
import { BuyerOrders } from './BuyerOrders';
import { NotificationPanel } from './NotificationPanel';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const socket = io(apiUrl);
type Auction = { id: string; title: string; category: string; currentPrice: string; status: string; seller: { displayName: string }; images: { url: string }[] };

export function Marketplace({ onSignIn, accessToken, userLabel }: { onSignIn: () => void; accessToken?: string; userLabel?: string }) {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('Loading auctions…');
  useEffect(() => { const update = ({ auctionId, amount }: { auctionId: string; amount: string }) => setAuctions((current) => current.map((auction) => auction.id === auctionId ? { ...auction, currentPrice: amount } : auction)); socket.on('auction:bid', update); return () => { socket.off('auction:bid', update); }; }, []);
  useEffect(() => { const timer = setTimeout(async () => { try { const response = await fetch(`${apiUrl}/api/auctions?query=${encodeURIComponent(query)}`); const result = await response.json(); setAuctions(result.auctions ?? []); result.auctions?.forEach((auction: Auction) => socket.emit('auction:join', auction.id)); setMessage(result.auctions?.length ? '' : 'No live or upcoming auctions yet.'); } catch { setMessage('The auction catalogue is unavailable. Start the API and try again.'); } }, 250); return () => clearTimeout(timer); }, [query]);
  return <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100"><header className="mx-auto flex max-w-6xl items-center justify-between"><h1 className="text-3xl font-bold text-cyan-400">Auctra</h1>{userLabel ? <div className="flex items-center gap-3"><NotificationPanel accessToken={accessToken!} /><p className="rounded border border-cyan-400 px-4 py-2 text-sm text-cyan-300">Signed in: {userLabel}</p></div> : <button onClick={onSignIn} className="rounded border border-cyan-400 px-4 py-2 text-cyan-300">Sign in</button>}</header><section className="mx-auto max-w-6xl py-16"><p className="text-cyan-400">DISCOVER LIVE VALUE</p><h2 className="mt-3 text-5xl font-bold">Find the next item worth bidding on.</h2><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search auctions or categories" className="mt-8 w-full max-w-xl rounded bg-slate-800 p-4" /><p className="mt-6 text-slate-400">{message}</p><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{auctions.map((auction) => <article key={auction.id} className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900"><div className="h-36 bg-slate-800">{auction.images[0] && <img src={auction.images[0].url} alt="" className="h-full w-full object-cover" />}</div><div className="p-5"><p className="text-sm text-cyan-400">{auction.status} · {auction.category}</p><h3 className="mt-2 text-xl font-semibold">{auction.title}</h3><p className="mt-3 text-slate-300">Current bid: ₹{auction.currentPrice}</p><p className="mt-2 text-sm text-slate-500">Seller: {auction.seller.displayName}</p>{accessToken && auction.status === 'LIVE' && <><BidPanel auctionId={auction.id} accessToken={accessToken} /><AutoBidPanel auctionId={auction.id} accessToken={accessToken} /></>}</div></article>)}</div>{accessToken && <BuyerOrders accessToken={accessToken} />}</section></main>;
}
