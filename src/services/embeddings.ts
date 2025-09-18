import axios from 'axios';
import { env } from '../config/env.js';

type EmbeddingResponse = { data: { embedding: number[] }[] };

const MAX_EMBED_CHARS = 3000;

export async function embedTexts(
  texts: string[],
  batchSize = 64,
  sleepMs = 150
): Promise<number[][]> {
  const safeTexts = texts.map((t) => (t.length > MAX_EMBED_CHARS ? t.slice(0, MAX_EMBED_CHARS) : t));
  const out: number[][] = [];

  for (let i = 0; i < safeTexts.length; i += batchSize) {
    const batch = safeTexts.slice(i, i + batchSize);
    const res = await axios.post<EmbeddingResponse>(
      'https://api.jina.ai/v1/embeddings',
      { input: batch, model: 'jina-embeddings-v2-base-en' },
      { headers: { Authorization: `Bearer ${env.JINA_API_KEY}` }, timeout: 30000 }
    );
    out.push(...res.data.data.map((d) => d.embedding));
    if (sleepMs) await new Promise((r) => setTimeout(r, sleepMs));
  }

  return out;
}
