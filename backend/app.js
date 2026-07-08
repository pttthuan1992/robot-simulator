const { App } = require('uWebSockets.js');
const qs = require('node:querystring');
const { connectDB, models } = require('./database/index.js');
const { validateRobotStatus } = require('./database/validators/robot-status-validator.js');
const redis = require('./redis.js');

const PORT = Number(process.env.PORT) || 8080;
const HISTORY_WINDOW_HOURS = 6;
const onlineRobotIds = new Set();

function sendJson(res, statusCode, payload) {
  res.cork(() => {
    res
      .writeStatus(String(statusCode))
      .writeHeader('Content-Type', 'application/json')
      .writeHeader('Access-Control-Allow-Origin', '*')
      .end(JSON.stringify(payload));
  });
}

const app = App({
  // Configure for production
  maxCompressedSize: 64 * 1024,
  maxBackpressure: 64 * 1024,
}).ws('/robots', {
  // Robot WebSocket connection handler
  message: async (ws, message) => {
    try {
      //Q1: Parse incoming robot data from the simulator. 
      const raw = JSON.parse(Buffer.from(message).toString());
      const data = {
        ...raw,
        robotId: ws.robotId,
        timestamp: raw.timestamp || new Date().toISOString(),
      };

      const { valid, errors } = validateRobotStatus(data);
      if (!valid) {
        console.warn(`Rejected invalid robot data from ${ws.robotId}: `, errors);
        return;
      }

      await models.RobotStatus.create(data);
      const payload = JSON.stringify({ type: 'robot-update', data });
      // Fan out via Redis so every worker/replica's dashboards get it; fall back
      // to a local publish when Redis is disabled (single-process local dev).
      if (redis.isEnabled()) await redis.publish(payload);
      else app.publish('robot-updates', payload);
      console.log(`Received data from ${ws.robotId}:`, data);
    } catch (error) {
      console.error('Error processing robot message:', error);
    }
  },

  open: (ws) => {
    // Subscribe
    ws.subscribe('robot-updates');
    if (ws.robotId) {
      if (redis.isEnabled()) redis.addOnline(ws.robotId);
      else onlineRobotIds.add(ws.robotId);
    }
    console.log(`Robot ${ws.robotId} connected`);
  },

  upgrade: (res, req, context) => {
    const upgradeAborted = { aborted: false };
    const secWebSocketKey = req.getHeader('sec-websocket-key');
    const secWebSocketProtocol = req.getHeader('sec-websocket-protocol');
    const secWebSocketExtensions = req.getHeader('sec-websocket-extensions');
    const query = qs.parse(req.getQuery()) || {};

    setTimeout(async () => {
      if (upgradeAborted.aborted) return;
      res.cork(async () => {
        res.upgrade(
          {
            robotId: query.robotId,
          },
          secWebSocketKey,
          secWebSocketProtocol,
          secWebSocketExtensions,
          context
        );
      });
    }, 300);

    res.onAborted(() => {
      upgradeAborted.aborted = true;
    });
  },

  close: (ws) => {
    console.log(`Robot ${ws.robotId} disconnected`);
    if (ws.robotId) {
      if (redis.isEnabled()) redis.removeOnline(ws.robotId);
      else onlineRobotIds.delete(ws.robotId);
    }
    const payload = JSON.stringify({ type: 'robot-offline', data: { robotId: ws.robotId } });
    if (redis.isEnabled()) redis.publish(payload);
    else app.publish('robot-updates', payload);
  }
}).ws('/dashboard', {
  message: (ws, message) => {
    try {
      const data = JSON.parse(Buffer.from(message).toString());
      // TODO: Handle dashboard-specific messages
      console.log('Dashboard message:', data);
    } catch (error) {
      console.error('Error processing dashboard message:', error);
    }
  },

  open: (ws) => {
    ws.subscribe('robot-updates');
    console.log('Dashboard client connected');
  },

  close: (ws, code, message) => {
    console.log('Dashboard client disconnected');
  }

}).get('/api/robots/:robotId/history', (res, req) => {
  let aborted = false;
  res.onAborted(() => {
    aborted = true;
  });

  (async () => {
    try {
      const robotId = decodeURIComponent(req.getParameter(0) || '');
      const query = qs.parse(req.getQuery() || '');
      const requestedHours = Number(query.hours);
      const rangeHours = Number.isFinite(requestedHours) && requestedHours > 0
        ? Math.min(requestedHours, 24)
        : HISTORY_WINDOW_HOURS;
      const since = new Date(Date.now() - rangeHours * 60 * 60 * 1000);

      const points = await models.RobotStatus.find({
        robotId,
        timestamp: { $gte: since },
      })
        .sort({ timestamp: 1 })
        .lean();

      if (aborted) {
        return;
      }

      const online = redis.isEnabled()
        ? await redis.isOnline(robotId)
        : onlineRobotIds.has(robotId);

      sendJson(res, 200, {
        robotId,
        status: online ? 'online' : 'offline',
        rangeHours,
        points: points.map((point) => ({
          timestamp: point.timestamp,
          batteryPercentage: point.batteryPercentage,
          wifiSignalStrength: point.wifiSignalStrength,
          isCharging: point.isCharging,
          temperature: point.temperature,
          memoryUsage: point.memoryUsage,
        })),
      });
    } catch (error) {
      if (aborted) {
        return;
      }
      console.error('Error loading robot history:', error);
      sendJson(res, 500, { error: 'Failed to load robot history' });
    }
  })();

}).listen(PORT, (token) => {
  if (token) {
    console.log(`🚀 Robot Fleet Server listening on port ${PORT}`);
  } else {
    console.log('❌ Failed to listen on port', PORT);
    process.exit(1);
  }
});

// Initialize database connection
connectDB().catch(console.error);

// Initialize Redis pub/sub fan-out. Every message received on the shared channel
// is re-broadcast to this worker's local WebSocket subscribers.
redis.initRedis((message) => {
  app.publish('robot-updates', message);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n📛 Shutting down server...');
  process.exit(0);
});

module.exports = app;
