import { FormEvent, useEffect, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
type Order = {
  id: string;
  total: string;
  status: string;
  auction: { title: string };
  buyer: { displayName: string; email: string };
  payment: { status: string } | null;
  delivery: {
    carrier: string | null;
    trackingNumber: string | null;
    status: string;
  } | null;
};

export function SellerOrders({ accessToken }: { accessToken: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState('');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  async function load() {
    const response = await fetch(`${apiUrl}/api/orders/sales`, { headers });
    const result = await response.json();
    setOrders(result.orders ?? []);
  }
  useEffect(() => {
    void load();
  }, []);
  async function ship(event: FormEvent<HTMLFormElement>, orderId: string) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(`${apiUrl}/api/orders/${orderId}/ship`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const result = await response.json();
    setMessage(result.message ?? 'Unable to mark the order as shipped.');
    if (response.ok) await load();
  }
  return (
    <section className="mt-10 border-t border-slate-700 pt-8">
      <h2 className="text-2xl font-bold">Sales and delivery</h2>
      <p className="mt-2 text-sm text-slate-400">
        Ship only after the demo payment is marked paid.
      </p>
      {message && <p className="mt-3 text-sm text-cyan-300">{message}</p>}
      <div className="mt-5 space-y-3">
        {orders.length ? (
          orders.map((order) => (
            <article
              key={order.id}
              className="rounded border border-slate-700 p-4"
            >
              <h3 className="font-semibold">{order.auction.title}</h3>
              <p className="mt-1 text-sm text-slate-400">
                Buyer: {order.buyer.displayName} ({order.buyer.email}) · ₹
                {order.total}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Order: {order.status} · Payment:{' '}
                {order.payment?.status ?? 'PENDING'}
              </p>
              {order.delivery && (
                <p className="mt-1 text-sm text-slate-400">
                  {order.delivery.status}: {order.delivery.carrier} ·{' '}
                  {order.delivery.trackingNumber}
                </p>
              )}
              {order.status === 'PAID' && (
                <form
                  onSubmit={(event) => void ship(event, order.id)}
                  className="mt-3 grid gap-2 sm:grid-cols-3"
                >
                  <input
                    name="carrier"
                    required
                    placeholder="Carrier"
                    className="rounded bg-slate-800 p-2"
                  />
                  <input
                    name="trackingNumber"
                    required
                    placeholder="Tracking number"
                    className="rounded bg-slate-800 p-2"
                  />
                  <button className="rounded bg-cyan-500 px-3 py-2 font-semibold text-slate-950">
                    Mark shipped
                  </button>
                </form>
              )}
            </article>
          ))
        ) : (
          <p className="text-slate-500">No orders to fulfil yet.</p>
        )}
      </div>
    </section>
  );
}
