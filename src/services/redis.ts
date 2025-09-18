import Redis from 'ioredis';
import { env } from '../config/env.js';
import { log } from './logger.js';

export const redis = new Redis(env.REDIS_URL);

redis.on('connect', () => log.info('Redis connected'));
redis.on('error', (e) => log.error('Redis error', e));

export async function getSessionHistory(sessionId: string) {
  const raw = await redis.get(`session:${sessionId}:history`);
  return raw ? (JSON.parse(raw) as Array<{ role: 'user' | 'assistant'; content: string }>) : [];
}

export async function appendToSession(
  sessionId: string,
  message: { role: 'user' | 'assistant'; content: string }
) {
  const history = await getSessionHistory(sessionId);
  history.push(message);
  if (history.length > 200) history.splice(0, history.length - 200);
  await redis.set(`session:${sessionId}:history`, JSON.stringify(history), 'EX', env.SESSION_TTL_SECONDS);
  return history;
}

export async function clearSession(sessionId: string) {
  await redis.del(`session:${sessionId}:history`);
}

export async function setTTL(sessionId: string) {
  await redis.expire(`session:${sessionId}:history`, env.SESSION_TTL_SECONDS);
}
