import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

import { AutoBidPanel } from './AutoBidPanel';
import { BidPanel } from './BidPanel';
import { BuyerOrders } from '../orders/BuyerOrders';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const socket = io(apiUrl);
type Auction = {
  id: string;
  title: string;
  category: string;
  currentPrice: string;
  status: string;
  seller: { displayName: string };
  images: { url: string }[];
};
const money = (value: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value));

export function Marketplace({
  accessToken,
  showOrders = false,
}: {
  accessToken?: string;
  showOrders?: boolean;
}) {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('Loading curated auctions…');
  const categories = useMemo(
    () => [...new Set(auctions.map((auction) => auction.category))].slice(0, 5),
    [auctions],
  );
  useEffect(() => {
    const update = ({
      auctionId,
      amount,
    }: {
      auctionId: string;
      amount: string;
    }) =>
      setAuctions((current) =>
        current.map((auction) =>
          auction.id === auctionId
            ? { ...auction, currentPrice: amount }
            : auction,
        ),
      );
    socket.on('auction:bid', update);
    return () => {
      socket.off('auction:bid', update);
    };
  }, []);
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${apiUrl}/api/auctions?query=${encodeURIComponent(query)}`,
        );
        const result = await response.json();
        setAuctions(result.auctions ?? []);
        result.auctions?.forEach((auction: Auction) =>
          socket.emit('auction:join', auction.id),
        );
        setMessage(
          result.auctions?.length ? '' : 'No auctions match this search yet.',
        );
      } catch {
        setMessage(
          'The auction catalogue is unavailable. Start the API and try again.',
        );
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);
  return (
    <section className="pb-16">
      <div className="auction-hero">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <p className="inline-flex rounded-full border border-[#dfc394]/50 bg-[#f6ead7]/15 px-4 py-2 text-xs font-bold tracking-[0.18em] text-[#f8ddad]">
            CURATED LIVE AUCTIONS
          </p>
          <div className="mt-7 max-w-3xl">
            <h1 className="font-serif text-5xl font-black leading-[.95] tracking-tight text-[#fffaf2] sm:text-7xl">
              Find the piece that becomes part of your story.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[#dfd8cc]">
              Discover remarkable lots from trusted sellers. Bid live, set a
              private maximum, and follow every step through delivery.
            </p>
          </div>
          <div className="mt-10 flex max-w-2xl items-center rounded-2xl bg-[#fffdf9] p-2 shadow-2xl">
            <span className="px-4 text-xl text-[#b8874c]">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search art, collectables, furniture…"
              className="min-w-0 flex-1 bg-transparent px-1 py-4 text-[#25352c] outline-none placeholder:text-[#927f6a]"
            />
            <span className="hidden rounded-xl bg-[#c36b45] px-5 py-3.5 text-sm font-bold text-white sm:inline">
              Explore lots
            </span>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-6">
        <div className="-mt-7 grid gap-0 overflow-hidden rounded-2xl border border-[#e3d6c4] bg-[#fffdf9] shadow-xl sm:grid-cols-3">
          <div className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9a7452]">
              Live marketplace
            </p>
            <p className="mt-1 font-serif text-xl font-bold">
              Transparent bidding
            </p>
          </div>
          <div className="border-y border-[#e8ddd0] p-5 sm:border-x sm:border-y-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9a7452]">
              Private maximums
            </p>
            <p className="mt-1 font-serif text-xl font-bold">
              Smart auto-bidding
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9a7452]">
              Secure hand-off
            </p>
            <p className="mt-1 font-serif text-xl font-bold">
              Payment to delivery
            </p>
          </div>
        </div>
      </div>
      <section className="mx-auto max-w-6xl px-6 pt-20">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-bold tracking-[0.18em] text-[#b0643f]">
              EXPLORE THE CATALOGUE
            </p>
            <h2 className="mt-2 font-serif text-4xl font-black text-[#25352c]">
              Current auctions
            </h2>
          </div>
          <span className="rounded-full border border-[#dfc394] bg-[#fffdf9] px-4 py-2 text-sm font-semibold text-[#766857]">
            ● Live bids update in real time
          </span>
        </div>
        {categories.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => setQuery('')}
              className={`rounded-full px-5 py-3 text-sm font-bold shadow-sm transition ${!query ? 'bg-[#294c3c] text-white' : 'border border-[#d7c9b8] bg-[#fffdf9] text-[#5d5040] hover:bg-[#f6ead7]'}`}
            >
              All lots
            </button>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setQuery(category)}
                className={`rounded-full px-5 py-3 text-sm font-bold shadow-sm transition ${query === category ? 'bg-[#294c3c] text-white' : 'border border-[#d7c9b8] bg-[#fffdf9] text-[#5d5040] hover:bg-[#f6ead7]'}`}
              >
                {category}
              </button>
            ))}
          </div>
        )}
        <p className="mt-6 text-sm text-[#766857]">{message}</p>
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {auctions.map((auction) => (
            <article
              key={auction.id}
              className="group overflow-hidden rounded-2xl border border-[#e3d6c4] bg-[#fffdf9] shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#d5c2a5] via-[#a68d6b] to-[#294c3c]">
                {auction.images[0] ? (
                  <img
                    src={auction.images[0].url}
                    alt={auction.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-serif text-7xl text-[#fffaf2]/75">
                    ◇
                  </div>
                )}
                <span
                  className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold shadow ${auction.status === 'LIVE' ? 'bg-[#c36b45] text-white' : 'bg-[#fffdf9] text-[#294c3c]'}`}
                >
                  {auction.status === 'LIVE' ? '● LIVE NOW' : 'UPCOMING'}
                </span>
              </div>
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#b0643f]">
                  {auction.category}
                </p>
                <h3 className="mt-2 font-serif text-2xl font-black text-[#25352c]">
                  {auction.title}
                </h3>
                <div className="mt-5 flex items-end justify-between border-y border-[#ecdfd0] py-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#8a7a66]">
                      Current bid
                    </p>
                    <p className="mt-1 font-serif text-3xl font-black text-[#294c3c]">
                      {money(auction.currentPrice)}
                    </p>
                  </div>
                  <p className="text-right text-xs leading-5 text-[#8a7a66]">
                    Verified seller
                    <br />
                    <span className="font-semibold text-[#4c6255]">
                      {auction.seller.displayName}
                    </span>
                  </p>
                </div>
                {accessToken && auction.status === 'LIVE' && (
                  <div className="mt-4">
                    <BidPanel
                      auctionId={auction.id}
                      accessToken={accessToken}
                    />
                    <AutoBidPanel
                      auctionId={auction.id}
                      accessToken={accessToken}
                    />
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
        {!auctions.length && !message.includes('Loading') && (
          <div className="mt-8 rounded-2xl border border-dashed border-[#cfbfae] bg-[#fffdf9] p-12 text-center">
            <p className="font-serif text-5xl text-[#b8874c]">◇</p>
            <h3 className="mt-3 font-serif text-2xl font-bold">
              Nothing in this collection yet
            </h3>
            <p className="mt-2 text-[#766857]">
              Try another category or clear your search to see all lots.
            </p>
            <button
              onClick={() => setQuery('')}
              className="mt-6 rounded-full bg-[#294c3c] px-5 py-3 font-bold text-white"
            >
              Clear search
            </button>
          </div>
        )}
        {accessToken && showOrders && <BuyerOrders accessToken={accessToken} />}
      </section>
    </section>
  );
}
