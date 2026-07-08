FROM node:20-slim AS builder
WORKDIR /app

# Bake the internal service URL at build time so Next.js rewrites resolve correctly
ARG BACKEND_URL=http://backend:8080
ARG WEBSOCKET_URL=ws://localhost
ARG API_BASE_URL=/api
ENV BACKEND_URL=$BACKEND_URL
ENV WEBSOCKET_URL=$WEBSOCKET_URL
ENV API_BASE_URL=$API_BASE_URL

COPY package.json ./
RUN npm install

COPY . .
RUN npm run build

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# standalone output: self-contained server + minimal footprint
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
