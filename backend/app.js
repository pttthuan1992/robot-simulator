const { App } = require('uWebSockets.js');
const qs = require('node:querystring');
const { connectDB, models } = require('./database/index.js');
const { validateRobotStatus } = require('./database/validators/robot-status-validator.js');

const PORT = process.env.PORT || 8080;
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
      app.publish('robot-updates', JSON.stringify({ type: 'robot-update', data }));
      console.log(`Received data from ${ws.robotId}:`, data);
    } catch (error) {
      console.error('Error processing robot message:', error);
    }
  },

  open: (ws) => {
    // Subscribe
    ws.subscribe('robot-updates');
    if (ws.robotId) {
      onlineRobotIds.add(ws.robotId);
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
      onlineRobotIds.delete(ws.robotId);
    }
    app.publish(
      'robot-updates',
      JSON.stringify({ type: 'robot-offline', data: { robotId: ws.robotId } })
    );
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

      sendJson(res, 200, {
        robotId,
        status: onlineRobotIds.has(robotId) ? 'online' : 'offline',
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

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n📛 Shutting down server...');
  process.exit(0);
});

module.exports = app;
