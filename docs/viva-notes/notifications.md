# In-app notifications

## Design

Notifications are stored in PostgreSQL before they are sent to the browser. This means users still see important events after refreshing the page or signing in later.

Each authenticated Socket.IO connection verifies its JWT and joins only its own private room: `user:<userId>`. The server emits a real-time event to that room after creating the database record.

## Events implemented

- Seller: auction approved, changes requested, scheduled, sold/unsold, payment received, delivery confirmed.
- Buyer: outbid, auction won, order shipped.

## Interview explanation

“Auctra uses persistent notifications for reliability and Socket.IO for instant delivery. The server verifies the JWT during the socket handshake, then joins a private user room. This prevents a browser from subscribing to another user’s notifications. The front end shows an unread count and can mark all notifications as read.”
