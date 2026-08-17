import { useEffect, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
type Order = {
  id: string;
  total: string;
  status: string;
  auction: { title: string };
  seller: { displayName: string };
  payment: { status: string } | null;
  delivery: {
    carrier: string | null;
    trackingNumber: string | null;
    status: string;
  } | null;
};

export function BuyerOrders({ accessToken }: { accessToken: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState('');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  async function load() {
    const response = await fetch(`${apiUrl}/api/orders/mine`, { headers });
    const result = await response.json();
    setOrders(result.orders ?? []);
  }
  useEffect(() => {
    void load();
  }, []);
  async function pay(orderId: string) {
    const response = await fetch(`${apiUrl}/api/orders/${orderId}/pay-demo`, {
      method: 'POST',
      headers,
    });
    const result = await response.json();
    setMessage(result.message ?? 'Unable to complete demo payment.');
    if (response.ok) await load();
  }
  async function confirm(orderId: string) {
    const response = await fetch(
      `${apiUrl}/api/orders/${orderId}/confirm-delivery`,
      { method: 'POST', headers },
    );
    const result = await response.json();
    setMessage(result.message ?? 'Unable to confirm delivery.');
    if (response.ok) await load();
  }
  return (
    <section className="mt-14 border-t border-slate-700 pt-8">
      <h2 className="text-2xl font-bold">My won auctions</h2>
      <p className="mt-2 text-sm text-slate-400">
        Orders appear here when a live auction ends. Demo payment does not
        charge real money.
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
                Seller: {order.seller.displayName} · Amount due: ₹{order.total}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Order: {order.status} · Payment:{' '}
                {order.payment?.status ?? 'PENDING'}
              </p>
              {order.delivery && (
                <p className="mt-1 text-sm text-slate-400">
                  Shipping: {order.delivery.carrier} · Tracking:{' '}
                  {order.delivery.trackingNumber}
                </p>
              )}
              {order.status === 'PENDING_PAYMENT' && (
                <button
                  onClick={() => void pay(order.id)}
                  className="mt-3 rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950"
                >
                  Complete demo payment
                </button>
              )}
              {order.status === 'SHIPPED' && (
                <button
                  onClick={() => void confirm(order.id)}
                  className="mt-3 rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950"
                >
                  Confirm delivery
                </button>
              )}
            </article>
          ))
        ) : (
          <p className="mt-4 text-slate-500">
            You have not won an auction yet.
          </p>
        )}
      </div>
    </section>
  );
}
