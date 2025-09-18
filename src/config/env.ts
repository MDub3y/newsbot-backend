import 'dotenv/config';

const required = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
};

export const env = {
  PORT: Number(process.env.PORT ?? 8080),
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? '*',

  REDIS_URL: required('REDIS_URL'),

  QDRANT_URL: required('QDRANT_URL'),
  QDRANT_API_KEY: process.env.QDRANT_API_KEY,
  QDRANT_COLLECTION: process.env.QDRANT_COLLECTION ?? 'news_articles',

  JINA_API_KEY: required('JINA_API_KEY'),

  GOOGLE_GEMINI_API_KEY: required('GOOGLE_GEMINI_API_KEY'),
  GEMINI_MODEL: process.env.GEMINI_MODEL ?? 'gemini-1.5-flash',

  SESSION_TTL_SECONDS: Number(process.env.SESSION_TTL_SECONDS ?? 3600),
  MAX_HISTORY_MESSAGES: Number(process.env.MAX_HISTORY_MESSAGES ?? 50),
};
