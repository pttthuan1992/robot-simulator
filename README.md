# Robot Simulator — Fleet Monitoring System

Simulate robot connections and monitor their status in real time. Robots stream
telemetry (battery, WiFi, temperature, memory, charging state) over WebSockets to
a clustered Node.js backend, which persists data to MongoDB and fans out live
updates to a Next.js dashboard.

## Architecture

```
                    ┌────────────┐
   Browser ───────► │   nginx    │ :80  (reverse proxy / load balancer)
                    └─────┬──────┘
              ┌───────────┼───────────────┐
              ▼           ▼                ▼
        ┌──────────┐  ┌──────────┐   WebSocket /dashboard, /robots
        │ frontend │  │ backend  │◄───────────────┐
        │ Next.js  │  │ uWS x4   │                │
        │  :3000   │  │  :8080   │           ┌──────────┐
        └──────────┘  └────┬─────┘           │simulator │ (5 robots)
                           │  │              └──────────┘
                    ┌──────┘  └──────┐
                    ▼                ▼
              ┌──────────┐    ┌──────────┐
              │ MongoDB  │    │  Redis   │  (cross-worker pub/sub + online set)
              └──────────┘    └──────────┘
```

- **Backend** runs 4 clustered workers on the same port via `SO_REUSEPORT`.
- **Redis** carries `robot-updates` between workers so every dashboard sees every
  robot (uWebSockets.js pub/sub is per-process).
- **nginx** proxies WebSocket + REST traffic to the backend and frontend.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, uWebSockets.js, Mongoose |
| Realtime fan-out | Redis (ioredis) |
| Database | MongoDB |
| Frontend | Next.js (App Router), React, Ant Design, Recharts |
| Reverse proxy | nginx |
| Orchestration | Docker Compose |

## Folder Structure

### Backend (`backend/`)

```
backend/
├── app.js                          # uWS server: WS handlers + REST history API
├── cluster.js                      # Forks workers (WORKERS env or CPU count, max 4)
├── redis.js                        # Redis pub/sub fan-out + shared online set
├── Dockerfile                      # node:20-slim image (matches uWS v20.33.0)
├── .dockerignore
├── package.json
├── database/
│   ├── index.js                    # Mongo connection + model registry
│   ├── models/
│   │   └── robot-status.js         # RobotStatus schema
│   └── validators/
│       └── robot-status-validator.js
└── simulator/
    └── robot-simulator.js          # Emulates a fleet of robots over WebSocket
```

### Frontend (`frontend/`)

```
frontend/
├── next.config.js                  # Env + /api rewrites to backend
├── Dockerfile                      # Multi-stage build → standalone runner
├── .dockerignore
├── package.json
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx                 # Dashboard (imports features/dashboard)
    │   ├── globals.css
    │   ├── lib/AntdRegistry.tsx
    │   └── robots/detail/page.tsx   # Detail route (imports features/robot-detail)
    ├── features/
    │   ├── dashboard/
    │   │   ├── index.ts             # Public barrel
    │   │   └── components/RobotList.tsx
    │   └── robot-detail/
    │       ├── index.ts             # Public barrel
    │       └── components/
    │           ├── RobotDetail.tsx  # Page state + data fetching
    │           └── MetricChart.tsx  # Downsampled telemetry chart (React.memo)
    ├── components/
    │   ├── batteryCell.tsx          # Shared UI primitive
    │   └── wifiSignal.tsx           # Shared UI primitive
    ├── hooks/
    │   ├── useWebSocket.ts          # WS connection + auto-reconnect
    │   ├── useRobots.ts             # Live robot map from the dashboard stream
    │   └── useAlerts.ts
    ├── lib/
    │   └── constants.ts             # Labels, WS paths, formats
    └── types/
        └── robot.ts
```

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Compose v2)
- For local (non-Docker) dev: Node.js 20, a running MongoDB, and Redis

## Quick Start (Docker)

Start the entire stack — MongoDB, Redis, backend (4 workers), simulator,
frontend, and nginx:

```bash
docker compose up -d
```

Then open:

| URL | Description |
|---|---|
| http://localhost | App via nginx (recommended) |
| http://localhost:3000 | Frontend directly |
| http://localhost:8080/api | Backend REST API directly |

## Docker Commands
```bash
docker compose down -v --remove-orphans
docker compose build --no-cache
docker compose up -d
```

## Local Development (without Docker)

Each part can run on the host. Requires MongoDB (and Redis for multi-worker mode).

```bash
# Backend (single process)
cd backend
npm install
npm start                # node app.js

# Simulator (in a separate terminal)
npm run simulator

# Frontend
cd frontend
npm install
npm run build
npm start              # http://localhost:3000

# Frontend dev mode
cd frontend 
npm install
npm run dev
```

## Environment Variables

### Backend
| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | Server port |
| `MONGO_URI` | `mongodb://localhost:27017/robot-fleet` | MongoDB connection |
| `REDIS_URL` | *(unset)* | Enables Redis pub/sub fan-out when set |
| `WORKERS` | CPU count | Worker count for `cluster.js` (capped at 4) |

### Frontend (build-time)
| Variable | Default | Description |
|---|---|---|
| `BACKEND_URL` | `http://backend:8080` | Internal URL for Next.js `/api` rewrites |
| `WEBSOCKET_URL` | `ws://localhost` | Browser WebSocket endpoint (via nginx) |
| `API_BASE_URL` | `/api` | Relative API path proxied by Next.js rewrites |

## API & WebSocket Endpoints

| Type | Path | Description |
|---|---|---|
| WS | `/robots?robotId=<id>` | Robots connect and stream telemetry |
| WS | `/dashboard` | Dashboard subscribes to live updates |
| REST | `GET /api/robots/:robotId/history?hours=<n>` | Historical telemetry (max 24h, default 6h) |

## Troubleshooting

| Symptom | Cause / Fix |
|---|---|
| `Cannot find uws_linux_x64_127.node` | Node version mismatch — backend image must be `node:20-slim` (matches uWS v20.33.0) |
| `Failed to listen on port 8080` | Port must be numeric — handled by `Number(process.env.PORT)` in `app.js` |
| Dashboard shows only some robots | Redis not running / `REDIS_URL` unset — start the `redis` service |
| `ssh: not found` / `server certificate verification failed` while building the backend | `uWebSockets.js` is a GitHub dependency. Building from only `package.json` makes npm `git clone` it over ssh/https, which fails behind a TLS-intercepting proxy. **Fix:** copy `package-lock.json` and run `npm ci` — with the lockfile, npm fetches the resolved commit as an HTTPS tarball from `codeload.github.com` (no `git`, no ssh, no TLS bypass) |
