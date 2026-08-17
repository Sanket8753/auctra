import { app } from './app.js';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { finalizeExpiredAuctions } from './orders/auction-finalization.service.js';
import { verifyAccessToken } from './auth/auth.tokens.js';

const port = Number(process.env.PORT ?? 3001);

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  },
});
app.set('io', io);
io.use((socket, next) => {
  const token = socket.handshake.auth.token as string | undefined;
  if (!token) return next();
  try {
    socket.data.userId = verifyAccessToken(token).sub;
    return next();
  } catch {
    return next(new Error('Unauthorised socket.'));
  }
});
io.on('connection', (socket) => {
  if (socket.data.userId) socket.join(`user:${socket.data.userId}`);
  socket.on('auction:join', (auctionId: string) =>
    socket.join(`auction:${auctionId}`),
  );
});

server.listen(port, () => {
  console.log(`Auctra API listening on http://localhost:${port}`);
  void finalizeExpiredAuctions(io);
  setInterval(() => void finalizeExpiredAuctions(io), 30_000);
});
