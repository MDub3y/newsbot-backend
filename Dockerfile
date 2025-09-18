# ---- deps ----
    FROM node:20-slim AS deps
    WORKDIR /app
    COPY package.json yarn.lock ./
    RUN corepack enable && yarn install --frozen-lockfile
    
    # ---- build ----
    FROM node:20-slim AS builder
    WORKDIR /app
    COPY --from=deps /app/node_modules ./node_modules
    COPY . .
    RUN corepack enable && yarn build    # must produce dist/
    
    # ---- runtime ----
    FROM node:20-slim
    WORKDIR /app
    ENV NODE_ENV=production
    COPY package.json yarn.lock ./
    # install only prod deps
    RUN corepack enable && yarn install --frozen-lockfile --production
    COPY --from=builder /app/dist ./dist
    EXPOSE 8080
    CMD ["node", "dist/src/server.js"]
    