import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { env } from './config/env.js';
import chatRoutes from './routes/chat.js';
import sessionRoutes from './routes/session.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
// app.use(compression()); // enable if you like
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ ok: true, env: env.NODE_ENV }));

// Mount routers (cast to any if your TS still complains)
app.use('/api/chat', chatRoutes as any);
app.use('/api/session', sessionRoutes as any);

export default app;
