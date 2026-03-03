import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import balanceRoutes from './routes/balance.js';
import profileRoutes from './routes/profile.js';
import transferRoutes from './routes/transfer.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/balance', balanceRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/transfer-funds', transferRoutes);

app.get('/health', (req, res) => res.json({ ok: true }));

app.get('/ready', (req, res) => {
  const state = mongoose.connection.readyState;
  const ok = state === 1;
  res.status(ok ? 200 : 503).json({ ok, mongodb: state === 1 ? 'connected' : 'disconnected' });
});

app.use(errorHandler);

export default app;
