import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';

import { authRouter } from './auth/auth.router.js';
import { auctionRouter } from './auctions/auction.router.js';
import { discoveryRouter } from './auctions/discovery.router.js';
import { bidRouter } from './bids/bid.router.js';
import { autoBidRouter } from './bids/auto-bid.router.js';
import { orderRouter } from './orders/order.router.js';
import { notificationRouter } from './notifications/notification.router.js';
import { adminRouter } from './admin/admin.router.js';

export const app = express();

app.use(
  cors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json());

app.get('/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
    service: 'auctra-api',
  });
});

app.use('/auth', authRouter);
app.use('/auctions', auctionRouter);
app.use('/api', discoveryRouter);
app.use('/api', bidRouter);
app.use('/api', autoBidRouter);
app.use('/api', orderRouter);
app.use('/api', notificationRouter);
app.use('/api', adminRouter);
