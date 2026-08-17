import { useEffect, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
type Notification = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export function NotificationsPage({ accessToken }: { accessToken: string }) {
  const [items, setItems] = useState<Notification[]>([]);
  const headers = { Authorization: `Bearer ${accessToken}` };
  async function load() {
    const response = await fetch(`${apiUrl}/api/notifications`, { headers });
    const result = await response.json();
    if (response.ok) setItems(result.notifications);
  }
  useEffect(() => {
    void load();
  }, []);
  async function readAll() {
    await fetch(`${apiUrl}/api/notifications/read-all`, {
      method: 'PATCH',
      headers,
    });
    await load();
  }
  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold tracking-[0.2em] text-cyan-400">
            AUCTRA ACCOUNT
          </p>
          <h1 className="mt-2 text-4xl font-bold">Notifications</h1>
        </div>
        <button
          onClick={() => void readAll()}
          className="rounded border border-cyan-400 px-4 py-2 text-cyan-300"
        >
          Mark all read
        </button>
      </div>
      <div className="mt-8 space-y-3">
        {items.length ? (
          items.map((item) => (
            <article
              key={item.id}
              className={`rounded-xl border border-slate-700 p-5 ${item.isRead ? 'bg-slate-900' : 'bg-cyan-950/40'}`}
            >
              <h2 className="font-semibold">{item.title}</h2>
              <p className="mt-2 text-slate-300">{item.message}</p>
              <p className="mt-3 text-xs text-slate-500">
                {new Date(item.createdAt).toLocaleString()}
              </p>
            </article>
          ))
        ) : (
          <p className="text-slate-400">No notifications yet.</p>
        )}
      </div>
    </section>
  );
}
