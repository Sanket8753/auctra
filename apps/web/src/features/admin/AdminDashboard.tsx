import { FormEvent, useEffect, useState } from 'react';

const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
type Person = { id: string; displayName: string; email: string };
type QueueAuction = {
  id: string;
  title: string;
  category: string;
  startingPrice: string;
  seller: Person;
};
type LiveAuction = QueueAuction & {
  currentPrice: string;
  endsAt: string | null;
  _count: { bids: number };
};
type EndedAuction = QueueAuction & {
  updatedAt: string;
  order: null | {
    total: string;
    buyer: Person;
    payment: { status: string } | null;
  };
};
type Risk = {
  user: Person & { suspendedAt: string | null };
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH';
  reasons: string[];
  verificationState: string;
};
type Monitor = {
  auction: LiveAuction & {
    minimumIncrement: string;
    bids: { id: string; amount: string; createdAt: string; bidder: Person }[];
  };
  risks: Risk[];
};
export type AdminPage = 'home' | 'finalize' | 'review' | 'schedule' | 'live';

const money = (value: string) => `₹${Number(value).toLocaleString('en-IN')}`;
const dateTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : 'Not scheduled';
const primary =
  'rounded-xl bg-[#294c3c] px-4 py-2.5 font-bold text-white shadow-sm transition hover:bg-[#1e3b2f]';

export function AdminDashboard({
  accessToken,
  page,
  auctionId,
  onNavigate,
}: {
  accessToken: string;
  page: AdminPage;
  auctionId?: string;
  onNavigate: (path: string) => void;
}) {
  const [pending, setPending] = useState<QueueAuction[]>([]);
  const [approved, setApproved] = useState<QueueAuction[]>([]);
  const [live, setLive] = useState<LiveAuction[]>([]);
  const [ended, setEnded] = useState<EndedAuction[]>([]);
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<QueueAuction | null>(
    null,
  );
  const [results, setResults] = useState<{ title?: string; outcome: string }[]>(
    [],
  );
  const [message, setMessage] = useState('Loading admin tools…');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
  };
  const get = async (path: string) => {
    const response = await fetch(`${apiUrl}${path}`, { headers });
    return { response, result: await response.json() };
  };
  async function load() {
    const [pendingRequest, approvedRequest, overviewRequest] =
      await Promise.all([
        get('/auctions/admin/pending'),
        get('/auctions/admin/approved'),
        get('/api/admin/overview'),
      ]);
    setPending(pendingRequest.result.auctions ?? []);
    setApproved(approvedRequest.result.auctions ?? []);
    setLive(overviewRequest.result.liveAuctions ?? []);
    setEnded(overviewRequest.result.endedAuctions ?? []);
    setMessage(
      pendingRequest.response.ok &&
        approvedRequest.response.ok &&
        overviewRequest.response.ok
        ? ''
        : 'Unable to load part of the admin console.',
    );
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (page === 'live' && auctionId) void viewAuction(auctionId);
  }, [page, auctionId]);
  async function viewAuction(id: string) {
    const { response, result } = await get(`/api/admin/auctions/${id}/monitor`);
    if (!response.ok)
      return setMessage(result.message ?? 'Unable to open auction monitoring.');
    setMonitor(result);
  }
  async function review(
    id: string,
    decision: 'APPROVED' | 'CHANGES_REQUESTED',
  ) {
    const note = window.prompt(
      decision === 'APPROVED'
        ? 'Approval note:'
        : 'What must the seller change?',
    );
    if (!note) return;
    const response = await fetch(`${apiUrl}/auctions/admin/${id}/review`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ decision, note }),
    });
    const result = await response.json();
    setMessage(
      response.ok
        ? `Auction ${decision === 'APPROVED' ? 'approved' : 'sent back for changes'}.`
        : result.message,
    );
    await load();
  }
  async function schedule(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const response = await fetch(`${apiUrl}/auctions/admin/${id}/schedule`, {
      method: 'POST',
      headers,
      body: JSON.stringify(
        Object.fromEntries(new FormData(event.currentTarget)),
      ),
    });
    const result = await response.json();
    setMessage(response.ok ? 'Auction scheduled.' : result.message);
    await load();
  }
  async function finaliseAuction(id: string) {
    const response = await fetch(
      `${apiUrl}/api/admin/auctions/${id}/finalize`,
      { method: 'POST', headers },
    );
    const result = await response.json();
    setResults(result.result ? [result.result] : []);
    setMessage(result.message ?? 'Unable to close auction.');
    await load();
  }
  async function moderate(
    user: Person,
    action: 'report' | 'suspend' | 'restore',
  ) {
    if (action === 'restore') {
      const response = await fetch(
        `${apiUrl}/api/admin/users/${user.id}/restore`,
        { method: 'POST', headers },
      );
      const result = await response.json();
      setMessage(result.message);
      if (auctionId) await viewAuction(auctionId);
      return;
    }
    const reason = window.prompt(
      action === 'report'
        ? `Why are you reporting ${user.displayName}?`
        : `Why are you restricting ${user.displayName}?`,
    );
    if (!reason) return;
    const minutes =
      action === 'suspend'
        ? window.prompt(
            'Timeout length in minutes. Leave blank for an indefinite suspension:',
            '60',
          )
        : null;
    const response = await fetch(
      `${apiUrl}/api/admin/users/${user.id}/${action === 'report' ? 'report' : 'suspend'}`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify(
          action === 'report'
            ? { reason }
            : { reason, minutes: minutes?.trim() ? Number(minutes) : null },
        ),
      },
    );
    const result = await response.json();
    setMessage(result.message);
    if (auctionId) await viewAuction(auctionId);
  }
  const card = (auction: QueueAuction) => (
    <article
      key={auction.id}
      className="rounded-2xl border border-[#e5dbcd] bg-white p-5 shadow-sm"
    >
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b56842]">
        {auction.category} · starts at {money(auction.startingPrice)}
      </p>
      <h3 className="mt-2 font-serif text-2xl font-bold text-[#294c3c]">
        {auction.title}
      </h3>
      <p className="mt-2 text-sm text-[#6d746c]">
        Seller: <strong>{auction.seller.displayName}</strong> ·{' '}
        {auction.seller.email}
      </p>
    </article>
  );
  const heading = (eyebrow: string, title: string, text: string) => (
    <div className="border-b border-[#d9cfc1] pb-7">
      <button
        onClick={() => onNavigate('/admin')}
        className="text-sm font-bold text-[#b56842] hover:underline"
      >
        ← Admin tools
      </button>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#b56842]">
        {eyebrow}
      </p>
      <h1 className="mt-2 font-serif text-4xl font-bold">{title}</h1>
      <p className="mt-2 max-w-2xl text-[#6d746c]">{text}</p>
    </div>
  );
  const risk = (id: string) =>
    monitor?.risks.find((item) => item.user.id === id);

  if (page === 'live')
    return (
      <main className="mx-auto max-w-7xl px-6 py-12 text-[#35443b] sm:px-10">
        {message && (
          <p className="mb-5 rounded-xl bg-[#f0e6da] p-4 text-base text-[#7b442c]">
            {message}
          </p>
        )}
        <h1 className="font-serif text-5xl font-bold">
          {monitor?.auction.title ?? 'Loading auction…'}
        </h1>
        {monitor && (
          <section className="mt-8 rounded-3xl border-2 border-[#294c3c] bg-white p-8 shadow-xl">
            <div className="grid gap-6 rounded-2xl bg-[#294c3c] p-7 text-white sm:grid-cols-4">
              <span className="text-lg">
                Starting
                <strong className="mt-1 block text-3xl">
                  {money(monitor.auction.startingPrice)}
                </strong>
              </span>
              <span className="text-lg">
                Current
                <strong className="mt-1 block text-3xl">
                  {money(monitor.auction.currentPrice)}
                </strong>
              </span>
              <span className="text-lg">
                Minimum increase
                <strong className="mt-1 block text-3xl">
                  {money(monitor.auction.minimumIncrement)}
                </strong>
              </span>
              <span className="text-lg">
                Ends
                <strong className="mt-2 block text-base">
                  {dateTime(monitor.auction.endsAt)}
                </strong>
              </span>
            </div>
            <p className="mt-6 rounded-xl bg-[#f8f4ed] p-5 text-base">
              Seller: <strong>{monitor.auction.seller.displayName}</strong> ·{' '}
              {monitor.auction.seller.email}
            </p>
            <h2 className="mt-8 font-serif text-3xl font-bold">Bid ladder</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-base">
                <thead className="border-b border-[#ded4c6] text-sm uppercase tracking-[0.12em] text-[#8a7867]">
                  <tr>
                    <th className="py-4">Time</th>
                    <th>Bidder</th>
                    <th>Bid</th>
                    <th>Risk signal</th>
                    <th>Admin action</th>
                  </tr>
                </thead>
                <tbody>
                  {monitor.auction.bids.map((bid) => {
                    const profile = risk(bid.bidder.id);
                    return (
                      <tr key={bid.id} className="border-b border-[#eee6db]">
                        <td className="py-5 text-[#6d746c]">
                          {dateTime(bid.createdAt)}
                        </td>
                        <td>
                          <strong>{bid.bidder.displayName}</strong>
                          <span className="block text-[#6d746c]">
                            {bid.bidder.email}
                          </span>
                        </td>
                        <td className="font-bold text-xl text-[#294c3c]">
                          {money(bid.amount)}
                        </td>
                        <td>
                          {profile ? (
                            <>
                              <span
                                className={`rounded-full px-3 py-1.5 text-sm font-bold ${profile.level === 'HIGH' ? 'bg-red-100 text-red-700' : profile.level === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}
                              >
                                {profile.level} · {profile.score}/100
                              </span>
                              <span className="mt-2 block text-sm text-[#6d746c]">
                                {profile.verificationState.replace('_', ' ')}{' '}
                                verification
                              </span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => void moderate(bid.bidder, 'report')}
                            className="rounded-lg border border-[#c98c70] px-3 py-2 text-sm font-bold text-[#9a4d32]"
                          >
                            Report
                          </button>
                          <button
                            onClick={() =>
                              void moderate(
                                bid.bidder,
                                profile?.user.suspendedAt
                                  ? 'restore'
                                  : 'suspend',
                              )
                            }
                            className="rounded-lg bg-[#294c3c] px-3 py-2 text-sm font-bold text-white"
                          >
                            {profile?.user.suspendedAt ? 'Restore' : 'Restrict'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    );

  if (page === 'finalize')
    return (
      <main className="mx-auto max-w-6xl px-5 py-10 text-[#35443b] sm:px-8">
        {heading(
          '01 · Close & publish outcomes',
          'Auction results',
          'Close each expired auction individually, then review its recorded result.',
        )}
        {message && <p className="mt-4 text-sm text-[#7b442c]">{message}</p>}
        {results.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {results.map((item, index) => (
              <span
                key={index}
                className="rounded-full bg-[#dce9df] px-3 py-2 text-sm font-semibold"
              >
                {item.title ?? 'Auction'} · {item.outcome}
              </span>
            ))}
          </div>
        )}
        <section className="mt-7">
          <h2 className="font-serif text-2xl font-bold">Live auctions</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {live.length ? (
              live.map((auction) => {
                const expired =
                  auction.endsAt && new Date(auction.endsAt) <= new Date();
                return (
                  <article
                    key={auction.id}
                    className="rounded-2xl border border-[#e5dbcd] bg-white p-5 shadow-sm"
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#b56842]">
                      {expired
                        ? `Expired ${dateTime(auction.endsAt)}`
                        : `Ends ${dateTime(auction.endsAt)}`}
                    </p>
                    <h3 className="mt-2 font-serif text-2xl font-bold">
                      {auction.title}
                    </h3>
                    <p className="mt-2 text-sm">
                      Seller: <strong>{auction.seller.displayName}</strong>
                      <br />
                      Current bid:{' '}
                      <strong>{money(auction.currentPrice)}</strong>
                    </p>
                    <button
                      onClick={() => {
                        if (
                          expired ||
                          window.confirm(
                            `End “${auction.title}” early? This cannot be undone.`,
                          )
                        )
                          void finaliseAuction(auction.id);
                      }}
                      className="mt-5 rounded-xl bg-[#c36b45] px-4 py-2.5 font-bold text-white hover:bg-[#aa5737]"
                    >
                      {expired ? 'Close auction' : 'End early'}
                    </button>
                  </article>
                );
              })
            ) : (
              <p className="text-[#6d746c]">There are no live auctions.</p>
            )}
          </div>
        </section>
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-bold">Closed auctions</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {ended.length ? (
              ended.map((auction) => (
                <article
                  key={auction.id}
                  className="rounded-2xl border border-[#e5dbcd] bg-white p-5 shadow-sm"
                >
                  <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#b56842]">
                    {auction.order ? 'Sold' : 'Unsold'} · closed{' '}
                    {dateTime(auction.updatedAt)}
                  </p>
                  <h3 className="mt-2 font-serif text-2xl font-bold">
                    {auction.title}
                  </h3>
                  <p className="mt-2 text-sm">
                    Seller: <strong>{auction.seller.displayName}</strong> ·{' '}
                    {auction.seller.email}
                  </p>
                  {auction.order ? (
                    <p className="mt-2 text-sm">
                      Winner: <strong>{auction.order.buyer.displayName}</strong>{' '}
                      · {auction.order.buyer.email}
                      <br />
                      Winning total:{' '}
                      <strong>{money(auction.order.total)}</strong> · Payment:{' '}
                      {auction.order.payment?.status ?? 'PENDING'}
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-[#7b442c]">
                      No winner — reserve price was not met.
                    </p>
                  )}
                </article>
              ))
            ) : (
              <p className="text-[#6d746c]">No completed auctions yet.</p>
            )}
          </div>
        </section>
      </main>
    );

  if (page === 'review')
    return (
      <main className="mx-auto max-w-6xl px-5 py-10 text-[#35443b] sm:px-8">
        {heading(
          '02 · Review queue',
          'Listings awaiting a decision',
          'Approve ready listings or give the seller a precise change request.',
        )}
        <div className="mt-7 space-y-5">
          {pending.length ? (
            pending.map((auction) => (
              <div key={auction.id}>
                {card(auction)}
                <div className="-mt-14 mr-5 flex justify-end gap-3">
                  <button
                    onClick={() => void review(auction.id, 'APPROVED')}
                    className={primary}
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => void review(auction.id, 'CHANGES_REQUESTED')}
                    className="rounded-xl border border-[#b8795c] px-4 py-2.5 font-bold text-[#9a4d32]"
                  >
                    Request changes
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="mt-6 text-[#6d746c]">
              No listings are waiting for review.
            </p>
          )}
        </div>
      </main>
    );

  if (page === 'schedule')
    return (
      <main className="mx-auto max-w-6xl px-5 py-10 text-[#35443b] sm:px-8">
        {heading(
          '03 · Schedule queue',
          'Approved listings ready to publish',
          'Select one auction, then choose its public start and end date and time.',
        )}
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {approved.length ? (
            approved.map((auction) => (
              <article
                key={auction.id}
                className="rounded-2xl border border-[#e5dbcd] bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b56842]">
                  {auction.category} · starts at {money(auction.startingPrice)}
                </p>
                <h2 className="mt-2 font-serif text-2xl font-bold">
                  {auction.title}
                </h2>
                <p className="mt-2 text-sm text-[#6d746c]">
                  Seller: {auction.seller.displayName}
                </p>
                <button
                  onClick={() => setSelectedSchedule(auction)}
                  className="mt-5 rounded-xl bg-[#c36b45] px-4 py-2.5 font-bold text-white hover:bg-[#aa5737]"
                >
                  Choose date & time
                </button>
              </article>
            ))
          ) : (
            <p className="mt-6 text-[#6d746c]">
              No approved listings are waiting to be scheduled.
            </p>
          )}
        </div>
        {selectedSchedule && (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#25352c]/45 p-5">
            <section
              role="dialog"
              aria-modal="true"
              className="w-full max-w-xl rounded-3xl bg-[#fffdf9] p-7 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b56842]">
                    Schedule auction
                  </p>
                  <h2 className="mt-2 font-serif text-3xl font-bold">
                    {selectedSchedule.title}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedSchedule(null)}
                  className="rounded-lg border border-[#d5c7b8] px-3 py-2 font-bold"
                >
                  ×
                </button>
              </div>
              <form
                onSubmit={(event) => {
                  void schedule(event, selectedSchedule.id);
                  setSelectedSchedule(null);
                }}
                className="mt-7 grid gap-4 sm:grid-cols-2"
              >
                <label className="text-sm font-semibold">
                  Start date & time
                  <input
                    name="startsAt"
                    required
                    type="datetime-local"
                    className="mt-2 block w-full rounded-xl border border-[#d5c7b8] bg-white p-3"
                  />
                </label>
                <label className="text-sm font-semibold">
                  End date & time
                  <input
                    name="endsAt"
                    required
                    type="datetime-local"
                    className="mt-2 block w-full rounded-xl border border-[#d5c7b8] bg-white p-3"
                  />
                </label>
                <div className="flex justify-end gap-3 sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSchedule(null)}
                    className="rounded-xl border border-[#d5c7b8] px-4 py-3 font-bold"
                  >
                    Cancel
                  </button>
                  <button className="rounded-xl bg-[#c36b45] px-5 py-3 font-bold text-white hover:bg-[#aa5737]">
                    Schedule auction
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    );

  return (
    <main className="mx-auto max-w-6xl px-5 py-12 text-[#35443b] sm:px-8">
      {message && (
        <p className="mb-5 rounded-xl bg-[#f0e6da] p-3 text-sm text-[#7b442c]">
          {message}
        </p>
      )}
      <section>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b56842]">
              Live monitoring
            </p>
            <h1 className="mt-1 font-serif text-4xl font-bold">
              Auctions happening now
            </h1>
          </div>
          <span className="rounded-full bg-[#dce9df] px-3 py-1 text-sm font-semibold text-[#294c3c]">
            {live.length} live
          </span>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {live.length ? (
            live.map((auction) => (
              <article
                key={auction.id}
                className="rounded-2xl bg-[#294c3c] p-6 text-[#fffaf4] shadow-lg"
              >
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#e7be85]">
                  Live · ends {dateTime(auction.endsAt)}
                </p>
                <h2 className="mt-2 font-serif text-2xl font-bold">
                  {auction.title}
                </h2>
                <div className="mt-5 grid grid-cols-2 gap-4 border-y border-white/20 py-4 text-sm">
                  <span>
                    Starting
                    <strong className="block text-lg">
                      {money(auction.startingPrice)}
                    </strong>
                  </span>
                  <span>
                    Current
                    <strong className="block text-lg">
                      {money(auction.currentPrice)}
                    </strong>
                  </span>
                  <span>
                    Seller
                    <strong className="block">
                      {auction.seller.displayName}
                    </strong>
                  </span>
                  <span>
                    Bids<strong className="block">{auction._count.bids}</strong>
                  </span>
                </div>
                <button
                  onClick={() => onNavigate(`/admin/live/${auction.id}`)}
                  className="mt-5 rounded-xl bg-[#e4ad68] px-4 py-2.5 font-bold text-[#243f34]"
                >
                  View live bidding
                </button>
              </article>
            ))
          ) : (
            <p className="text-[#6d746c]">
              There are no live auctions right now. Run the seed command to add
              demo lots.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
