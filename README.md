# RAG Chat Backend (TypeScript, Express, WebSocket)

Production-ready backend for a news RAG chatbot.

## Features
- RAG: Jina embeddings + Qdrant vector DB
- LLM: Gemini 1.5 Flash streaming
- Sessions: Redis with TTL, per-session history
- API: REST for history/reset, WebSocket for streaming chat
- Security: Helmet, CORS, compression
- Deployed on Render/Fly (recommended); Redis (Upstash); Qdrant Cloud

## Env
Copy `.env.example` to `.env` and fill keys.

## Run (dev)
```bash
yarn i
yarn run dev
# In another terminal: run Qdrant & Redis locally or via docker-compose
