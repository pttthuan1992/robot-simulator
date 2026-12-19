# Robot Simulator — Real-time Fleet Monitoring

Real-time monitoring for a fleet of robots. Each robot streams telemetry (battery, Wi-Fi,
temperature, memory, charging) every second over WebSockets to a clustered Node.js backend.
The backend validates and stores each reading in MongoDB and pushes it live to a Next.js
dashboard with alerts and history charts.

![Node.js](https://img.shields.io/badge/Node.js_20-339933?logo=nodedotjs&logoColor=white)
![uWebSockets.js](https://img.shields.io/badge/uWebSockets.js-000000?logo=socketdotio&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Ant Design](https://img.shields.io/badge/Ant_Design-0170FE?logo=antdesign&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_7-47A248?logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis_7-DC382D?logo=redis&logoColor=white)
![nginx](https://img.shields.io/badge/nginx-009639?logo=nginx&logoColor=white)
![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white)

## Architecture

```mermaid
flowchart LR
  R["Robots<br/>simulator"] -->|WebSocket telemetry| BE["Backend<br/>Node.js + uWebSockets.js"]
  BE -->|store| DB[("MongoDB")]
  BE -->|WebSocket live updates| FE["Frontend<br/>Next.js dashboard"]
  FE -->|REST history| BE
```

### Detailed view

```mermaid
flowchart LR
  SIM["Simulator<br/>5 robots · 1 reading/s"]
  BR["Browser<br/>dashboard + detail page"]

  subgraph PROXY["nginx :80"]
    NG["/robots, /dashboard → WebSocket<br/>/api → backend<br/>/ → frontend"]
  end

  subgraph BACK["Backend · cluster.js (4 workers, SO_REUSEPORT)"]
    direction TB
    W1["Worker 1..4<br/>validate → save → publish"]
  end

  FE["Next.js :3000"]
  MDB[("MongoDB<br/>robotstatuses<br/>index robotId + timestamp")]
  RD[("Redis<br/>robot-updates channel<br/>online-robots set")]

  SIM -->|"WS /robots?robotId="| W1
  BR --> NG
  NG -->|pages| FE
  NG -->|"WS /dashboard · GET /api/robots/:id/history"| W1
  W1 -->|insert reading| MDB
  W1 <-->|"publish / subscribe<br/>online status"| RD
```

A robot and a dashboard usually connect to **different workers**. uWebSockets.js pub/sub
only reaches clients on the same process, so every worker publishes to a shared Redis
channel and re-broadcasts what it receives. That way every dashboard sees every robot.

## Tech stack

| Layer | Technologies |
|---|---|
| **Backend** | Node.js 20, uWebSockets.js, `node:cluster`, Mongoose |
| **Real-time fan-out** | Redis pub/sub (ioredis) |
| **Database** | MongoDB 7 |
| **Frontend** | Next.js 15 (App Router), React, TypeScript, Ant Design, Recharts |
| **Infrastructure** | nginx reverse proxy with WebSocket upgrade, Docker Compose |

## Demo

| Clip | |
|---|---|
| Live dashboard: robots streaming telemetry and alerts  |

https://github.com/user-attachments/assets/d1cd3b8a-022b-4304-82e6-5bd6cde5af83


| Robot detail: history charts |

https://github.com/user-attachments/assets/f0eff6ab-c6b6-418a-a364-b65a2d86ce95



## Engineering highlights

- **Multi-core WebSocket server:** 4 workers share one port through `SO_REUSEPORT`. Each worker binds the port itself because uWebSockets.js can't use Node's cluster port sharing. A crash-loop guard backs off restarts and stops after 5 crashes in 10 seconds.
- **Every dashboard sees every robot:** Redis pub/sub delivers each update to all workers, and a shared Redis set tracks which robots are online across the cluster.
- **Bad data is rejected before saving:** each reading is checked for ranges (battery 0–100, Wi-Fi −100–0 dBm, and so on) before it is written to MongoDB.
- **Fast history lookups:** a compound index on `robotId + timestamp` serves the history API. The window is capped at 24 hours, and requests cancelled by the client are dropped.
- **Responsive dashboard:** the WebSocket reconnects automatically, charts are reduced to at most 360 points, and chart components skip unneeded re-renders.
- **Battery alerts:** a warning when battery drops below 20% while not charging, and a critical alert if it stays low for over 5 minutes. Both clear when the robot recovers.

## Project structure

```text
backend/
  app.js             WebSocket handlers + REST history API
  cluster.js         Starts the workers, restarts them with back-off
  redis.js           Pub/sub fan-out + shared online set
  database/          Mongo connection, RobotStatus model, validator
  simulator/         Simulated robot fleet
frontend/src/
  app/               Next.js routes: dashboard, robot detail
  features/          dashboard/ and robot-detail/ components
  hooks/             useWebSocket, useRobots, useAlerts
compose.yml          MongoDB, Redis, backend, simulator, frontend, nginx
nginx.conf           Routes WebSocket, API and page traffic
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

## API Documentation

### REST

#### `GET /api/robots/:robotId/history`
Returns a robot's telemetry history within a time window, plus its current online status.

**Path params**
| Param | Type | Description |
|---|---|---|
| `robotId` | string | The robot identifier (e.g. `00001`) |

**Query params**
| Param | Type | Default | Description |
|---|---|---|---|
| `hours` | number | `6` | Lookback window in hours (clamped to a max of `24`) |

**Response `200 OK`**
```json
{
  "robotId": "00001",
  "status": "online",
  "rangeHours": 6,
  "points": [
    {
      "timestamp": "2026-07-08T08:00:00.000Z",
      "batteryPercentage": 88.5,
      "wifiSignalStrength": -66,
      "isCharging": false,
      "temperature": 63.3,
      "memoryUsage": 44
    }
  ]
}
```
| Field | Type | Description |
|---|---|---|
| `robotId` | string | Echoed robot id |
| `status` | `"online"` \| `"offline"` | Derived from the shared Redis `online-robots` set (falls back to in-process state without Redis) |
| `rangeHours` | number | Effective window applied |
| `points` | array | Telemetry points sorted oldest → newest |

**Errors**
| Status | Body | When |
|---|---|---|
| `500` | `{ "error": "Failed to load robot history" }` | Unexpected server/database error |

> CORS: responses include `Access-Control-Allow-Origin: *`.

## Database Schema

MongoDB database `robot-fleet`, collection **`robotstatuses`** (Mongoose model `RobotStatus`). One document is inserted per telemetry frame (time-series style).

| Field | Type | Constraints | Description |
|---|---|---|---|
| `robotId` | String | required, trimmed | Robot identifier |
| `batteryPercentage` | Number | required, `0–100` | Battery level (%) |
| `wifiSignalStrength` | Number | required, `-100–0` | WiFi signal (dBm) |
| `isCharging` | Boolean | required | Whether the robot is charging |
| `temperature` | Number | required | Temperature (°C) |
| `memoryUsage` | Number | required, `0–100` | Memory usage (%) |
| `timestamp` | Date | required | Robot-reported time of the reading |
| `receivedAt` | Date | auto | Server insert time (`createdAt` alias) |
| `_id` | ObjectId | auto | Document id |

**Indexes**
| Index | Purpose |
|---|---|
| `{ robotId: 1, timestamp: -1 }` | Fast per-robot history lookups, newest first |

## Troubleshooting

| Symptom | Cause / Fix |
|---|---|
| `Cannot find uws_linux_x64_127.node` | Node version mismatch — backend image must be `node:20-slim` (matches uWS v20.33.0) |
| `Failed to listen on port 8080` | Port must be numeric — handled by `Number(process.env.PORT)` in `app.js` |
| Dashboard shows only some robots | Redis not running / `REDIS_URL` unset — start the `redis` service |
| `ssh: not found` / `server certificate verification failed` while building the backend | `uWebSockets.js` is a GitHub dependency. Building from only `package.json` makes npm `git clone` it over ssh/https, which fails behind a TLS-intercepting proxy. **Fix:** copy `package-lock.json` and run `npm ci` — with the lockfile, npm fetches the resolved commit as an HTTPS tarball from `codeload.github.com` (no `git`, no ssh, no TLS bypass) |
