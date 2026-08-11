import { app } from './app.js';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { finalizeExpiredAuctions } from './orders/auction-finalization.service.js';

const port = Number(process.env.PORT ?? 3001);

const server = createServer(app);
const io = new Server(server, { cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173', credentials: true } });
app.set('io', io);
io.on('connection', (socket) => socket.on('auction:join', (auctionId: string) => socket.join(`auction:${auctionId}`)));

server.listen(port, () => {
  console.log(`Auctra API listening on http://localhost:${port}`);
  void finalizeExpiredAuctions();
  setInterval(() => void finalizeExpiredAuctions(), 30_000);
});
