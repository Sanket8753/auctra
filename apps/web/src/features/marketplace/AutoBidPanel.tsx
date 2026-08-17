import { FormEvent, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export function AutoBidPanel({
  auctionId,
  accessToken,
}: {
  auctionId: string;
  accessToken: string;
}) {
  const [message, setMessage] = useState('');
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const maximum = new FormData(event.currentTarget).get('maximum');
    const response = await fetch(
      `${apiUrl}/api/auctions/${auctionId}/auto-bid`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ maximum }),
      },
    );
    const result = await response.json();
    setMessage(result.message ?? 'Unable to save auto-bid.');
  }
  return (
    <form onSubmit={save} className="mt-4 border-t border-[#ecdfd0] pt-4">
      <p className="mb-2 text-xs font-semibold text-[#766857]">
        Private maximum — never shown to other bidders.
      </p>
      <div className="flex gap-2">
        <input
          name="maximum"
          required
          type="number"
          step="0.01"
          placeholder="Maximum bid"
          className="min-w-0 flex-1 rounded-xl border border-[#d7c9b8] bg-[#fffaf2] p-3 text-[#25352c] outline-none focus:border-[#b0643f]"
        />
        <button className="rounded-xl border-2 border-[#294c3c] px-4 font-bold text-[#294c3c] transition hover:bg-[#294c3c] hover:text-white">
          Auto-bid
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-[#766857]">{message}</p>}
    </form>
  );
}
