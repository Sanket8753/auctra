import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
type Notification = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

export function NotificationPanel({ accessToken }: { accessToken: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const headers = { Authorization: `Bearer ${accessToken}` };
  async function load() {
    const response = await fetch(`${apiUrl}/api/notifications`, { headers });
    const result = await response.json();
    if (response.ok) {
      setItems(result.notifications);
      setUnread(result.unreadCount);
    }
  }
  useEffect(() => {
    void load();
    const socket = io(apiUrl, { auth: { token: accessToken } });
    socket.on('notification:new', () => void load());
    return () => {
      socket.close();
    };
  }, [accessToken]);
  async function readAll() {
    await fetch(`${apiUrl}/api/notifications/read-all`, {
      method: 'PATCH',
      headers,
    });
    await load();
  }
  return (
    <div className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          if (!open) void load();
        }}
        className="rounded border border-cyan-400 px-3 py-2 text-sm text-cyan-300"
      >
        Notifications{unread ? ` (${unread})` : ''}
      </button>
      {open && (
        <section className="absolute right-0 z-10 mt-2 w-80 rounded border border-slate-700 bg-slate-900 p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Notifications</h2>
            {unread > 0 && (
              <button
                onClick={() => void readAll()}
                className="text-xs text-cyan-300"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="mt-3 max-h-80 space-y-2 overflow-auto">
            {items.length ? (
              items.map((item) => (
                <article
                  key={item.id}
                  className={`rounded p-3 text-sm ${item.isRead ? 'bg-slate-800' : 'bg-cyan-950'}`}
                >
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-slate-300">{item.message}</p>
                </article>
              ))
            ) : (
              <p className="text-sm text-slate-400">No notifications yet.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
