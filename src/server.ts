import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import app from './app.js';
import { env } from './config/env.js';
import { log } from './services/logger.js';
import { search } from './services/vectorStore.js';
import { streamRagAnswer } from './services/llm.js';
import { appendToSession, setTTL } from './services/redis.js';

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

// small helper
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

wss.on('connection', (ws: WebSocket) => {
  // tell the client we're ready
  safeSend(ws, { type: 'init' });

  ws.on('message', async (raw: WebSocket.RawData) => {
    try {
      const payload = JSON.parse(raw.toString());

      // ---- normalize inbound payload (support both new & legacy clients) ----
      // New:
      //   { type: 'user_message', sessionId, content, topK? }
      // Legacy:
      //   { type: 'start', sessionId, message, topK? }
      const isNew = payload?.type === 'user_message';
      const isLegacy = payload?.type === 'start';

      const sessionId: string | undefined = payload?.sessionId;
      const question: string | undefined = isNew ? payload?.content : (isLegacy ? payload?.message : undefined);
      const topK: number = clamp(Number(payload?.topK ?? 5), 1, 10);

      if (!sessionId || !question) {
        safeSend(ws, { type: 'error', message: 'invalid payload' });
        return;
      }

      // save user question
      await appendToSession(sessionId, { role: 'user', content: question });

      // retrieve context
      const hits = await search(question, topK);

      // stream LLM and accumulate full answer
      let buffer = '';
      for await (const chunk of streamRagAnswer(
        question,
        hits.map((h) => ({ text: h.text, source: h.source }))
      )) {
        buffer += chunk;
        safeSend(ws, { type: 'assistant_chunk', content: chunk });
      }

      // persist the FINAL assistant answer (no placeholder)
      await appendToSession(sessionId, { role: 'assistant', content: buffer });
      await setTTL(sessionId);

      // notify client stream finished (optionally include sources)
      safeSend(ws, {
        type: 'assistant_done',
        // uncomment if you want to surface in UI later:
        // sources: hits.map(h => ({ source: h.source, score: h.score }))
      });
    } catch (e: any) {
      log.warn('WS error:', e?.message ?? e);
      safeSend(ws, { type: 'error', message: e?.message ?? 'ws error' });
    }
  });

  // optional heartbeat so connections don’t linger forever
  ws.on('error', () => {});
});

function safeSend(ws: WebSocket, data: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

server.listen(env.PORT, () => log.info(`HTTP+WS server on :${env.PORT}`));
