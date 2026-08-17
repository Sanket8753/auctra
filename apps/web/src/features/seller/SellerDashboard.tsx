import { FormEvent, useState } from 'react';
import { SellerOrders } from './SellerOrders';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

export function SellerDashboard({ accessToken }: { accessToken: string }) {
  const [message, setMessage] = useState('');
  const [draftId, setDraftId] = useState<string | null>(null);

  async function createDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(`${apiUrl}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok)
      return setMessage(result.message ?? 'Unable to create draft.');
    setDraftId(result.auction.id);
    setMessage(
      `Draft created: ${result.auction.title}. You can now submit it for admin review.`,
    );
  }

  async function submitForReview() {
    if (!draftId) return;
    const response = await fetch(`${apiUrl}/auctions/${draftId}/submit`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const result = await response.json();
    setMessage(
      response.ok
        ? 'Auction submitted for review.'
        : (result.message ?? 'Unable to submit auction.'),
    );
  }

  return (
    <>
      <section className="mt-10 border-t border-slate-700 pt-8">
        <h2 className="text-2xl font-bold">Seller workspace</h2>
        <p className="mt-2 text-slate-400">
          Create a draft first. It will not be visible to buyers until an admin
          approves it.
        </p>
        <form className="mt-5 grid gap-3" onSubmit={createDraft}>
          <input
            name="title"
            required
            minLength={5}
            placeholder="Auction title"
            className="rounded bg-slate-800 p-3"
          />
          <textarea
            name="description"
            required
            minLength={20}
            placeholder="Describe the item (20+ characters)"
            className="rounded bg-slate-800 p-3"
          />
          <input
            name="category"
            required
            placeholder="Category"
            className="rounded bg-slate-800 p-3"
          />
          <input
            name="startingPrice"
            required
            type="number"
            min="1"
            step="0.01"
            placeholder="Starting price"
            className="rounded bg-slate-800 p-3"
          />
          <input
            name="reservePrice"
            type="number"
            min="1"
            step="0.01"
            placeholder="Reserve price (optional)"
            className="rounded bg-slate-800 p-3"
          />
          <input
            name="minimumIncrement"
            required
            type="number"
            min="1"
            step="0.01"
            placeholder="Minimum bid increase"
            className="rounded bg-slate-800 p-3"
          />
          <button className="rounded bg-cyan-500 p-3 font-semibold text-slate-950">
            Save draft
          </button>
        </form>
        {draftId && (
          <button
            onClick={submitForReview}
            className="mt-3 rounded border border-cyan-400 px-4 py-2 text-cyan-300"
          >
            Submit draft for review
          </button>
        )}
        {message && <p className="mt-4 text-slate-300">{message}</p>}
      </section>
      <SellerOrders accessToken={accessToken} />
    </>
  );
}
