import { QdrantClient } from '@qdrant/js-client-rest';
import { env } from '../config/env.js';
import { embedTexts } from './embeddings.js';
import { log } from './logger.js';

const client = new QdrantClient(
  env.QDRANT_API_KEY ? { url: env.QDRANT_URL, apiKey: env.QDRANT_API_KEY } : { url: env.QDRANT_URL }
);

export type DocPoint = {
  id: string | number;
  text: string;
  source: string;
  publishedAt?: string | null;
  title?: string | null;
};

export async function ensureCollection() {
  const collections = await client.getCollections();
  const exists = collections.collections.some((c) => c.name === (env.QDRANT_COLLECTION || 'news_articles'));
  if (!exists) {
    await client.createCollection(env.QDRANT_COLLECTION || 'news_articles', {
      vectors: { size: 768, distance: 'Cosine' },
    });
    log.info(`Created collection ${env.QDRANT_COLLECTION || 'news_articles'}`);
  }
}

export async function upsertDocuments(docs: DocPoint[], upsertBatch = 128) {
  await ensureCollection();

  const embeddings = await embedTexts(docs.map((d) => d.text));

  const points = docs.map((d, i) => {
    const vector = embeddings[i];
    if (!vector) throw new Error(`Missing embedding at index ${i}`);
    return {
      id: d.id,
      vector,
      payload: {
        text: d.text,
        source: d.source,
        publishedAt: d.publishedAt ?? null,
        title: d.title ?? null,
      },
    };
  });

  for (let i = 0; i < points.length; i += upsertBatch) {
    const batch = points.slice(i, i + upsertBatch);
    await client.upsert(env.QDRANT_COLLECTION || 'news_articles', { points: batch, wait: true });
  }
}

export async function search(query: string, k = 5) {
  const [vec] = await embedTexts([query]);
  if (!vec) throw new Error('Query embedding failed');
  const res = await client.search(env.QDRANT_COLLECTION || 'news_articles', {
    vector: vec,
    limit: k,
    with_payload: true,
  });
  return res.map((hit) => ({
    score: hit.score,
    text: (hit.payload as any).text as string,
    source: (hit.payload as any).source as string,
    publishedAt: ((hit.payload as any).publishedAt as string) || null,
    title: ((hit.payload as any).title as string) || null,
  }));
}
