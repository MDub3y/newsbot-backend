import { Router } from 'express';
import { appendToSession, setTTL } from '../services/redis.js';
import { search } from '../services/vectorStore.js';
import { streamRagAnswer } from '../services/llm.js';

const router = Router();

router.post('/', async (req, res) => {
  const { sessionId, message, question, topK = 5 } = (req.body ?? {}) as {
    sessionId?: string;
    message?: string;
    question?: string;
    topK?: number;
  };

  const q = (message ?? question ?? '').trim();
  if (!sessionId || !q) {
    return res.status(400).json({ error: 'sessionId and message/question are required' });
  }

  await appendToSession(sessionId, { role: 'user', content: q });

  const hits = await search(q, Math.min(Math.max(topK, 1), 10));

  let answer = '';
  for await (const chunk of streamRagAnswer(
    q,
    hits.map(h => ({ text: h.text, source: h.source }))
  )) {
    answer += chunk;
  }

  await appendToSession(sessionId, { role: 'assistant', content: answer });
  await setTTL(sessionId);

  res.json({
    answer,
    contexts: hits.map(h => ({
      source: h.source,
      score: h.score,
      publishedAt: h.publishedAt ?? null,
    })),
  });
});

router.post('/ask', async (req, res, next) => {
  (req as any).body = {
    ...req.body,
    message: (req.body?.message ?? req.body?.question) as string,
  };
  next();
}, router);

export default router;
