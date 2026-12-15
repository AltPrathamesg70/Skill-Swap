import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { config } from './config.js';
import { connectDb } from './db.js';
import { attachSocket } from './socket.js';
import { User } from './models/User.js';
import { seed } from './seed.js';
import { LEVELS, REPORT_REASONS, SKILL_CATALOG, WEEKDAYS } from './data/catalog.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import matchRoutes from './routes/matches.js';
import exchangeRoutes from './routes/exchanges.js';
import conversationRoutes from './routes/conversations.js';
import reportRoutes from './routes/reports.js';
import dashboardRoutes from './routes/dashboard.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/skills', (_req, res) => {
  res.json({ skills: SKILL_CATALOG, levels: LEVELS, weekdays: WEEKDAYS, reasons: REPORT_REASONS });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/exchanges', exchangeRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

app.use((error, _req, res, _next) => {
  if (error.code === 11000) {
    const message = error.keyPattern?.email ? 'An account with that email already exists' : 'That already exists';
    return res.status(409).json({ error: message });
  }
  if (error.name === 'CastError') return res.status(404).json({ error: 'Not found' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : error.message });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: config.clientOrigin, credentials: true },
});
app.set('io', io);
attachSocket(io);

await connectDb();
if ((await User.countDocuments()) === 0) {
  console.log('Empty database — seeding the demo campus');
  await seed();
}

server.listen(config.port, () => {
  console.log(`SkillSwap API on http://localhost:${config.port}`);
});
