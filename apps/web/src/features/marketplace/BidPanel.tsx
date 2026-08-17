import { FormEvent, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
export function BidPanel({
  auctionId,
  accessToken,
}: {
  auctionId: string;
  accessToken: string;
}) {
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = new FormData(event.currentTarget).get('amount');
    const response = await fetch(`${apiUrl}/api/auctions/${auctionId}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ amount }),
    });
    const result = await response.json();
    setMessage(response.ok ? 'Bid placed successfully.' : result.message);
  }
  return (
    <form onSubmit={submit} className="mt-5 flex gap-2">
      <input
        name="amount"
        required
        type="number"
        step="0.01"
        placeholder="Your bid"
        className="min-w-0 flex-1 rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-3 text-[#25352c] outline-none focus:border-[#b0643f]"
      />
      <button className="rounded-xl bg-[#c36b45] px-5 font-bold text-white shadow-sm transition hover:bg-[#a95334]">
        Place bid
      </button>
      {message && (
        <span className="self-center text-xs text-[#766857]">{message}</span>
      )}
    </form>
  );
}
