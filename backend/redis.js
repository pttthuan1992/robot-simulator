'use strict';

/**
 * Redis pub/sub layer for cross-worker / cross-replica fan-out.
 *
 * uWebSockets.js `app.publish()` only reaches subscribers on the SAME worker
 * process. With clustering (multiple workers) or multiple backend replicas,
 * a robot and the dashboard usually land on different processes, so the
 * dashboard would only see a subset of robots.
 *
 * This module publishes every robot update to a shared Redis channel. Each
 * worker subscribes to that channel and re-broadcasts messages to its own
 * local WebSocket subscribers — so every dashboard sees every robot.
 *
 * Online status is tracked in a shared Redis set so the history endpoint
 * reports the correct online/offline state regardless of which worker the
 * robot is connected to.
 *
 * If REDIS_URL is not set (e.g. local single-process `npm start`), the module
 * is disabled and the caller falls back to local `app.publish`.
 */
const Redis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL;
const CHANNEL = 'robot-updates';
const ONLINE_SET = 'online-robots';

let pub = null;
let sub = null;

const isEnabled = () => Boolean(REDIS_URL);

/**
 * Initialise Redis clients. `onMessage` is invoked with the raw message string
 * for every message received on the shared channel.
 */
function initRedis(onMessage) {
  if (!isEnabled()) return null;

  pub = new Redis(REDIS_URL);
  sub = new Redis(REDIS_URL);

  pub.on('error', (err) => console.error('[redis] pub error:', err.message));
  sub.on('error', (err) => console.error('[redis] sub error:', err.message));

  sub.subscribe(CHANNEL, (err) => {
    if (err) console.error('[redis] subscribe failed:', err.message);
    else console.log(`[redis] subscribed to "${CHANNEL}"`);
  });

  sub.on('message', (channel, message) => {
    if (channel === CHANNEL) onMessage(message);
  });

  return { pub, sub };
}

async function publish(message) {
  if (pub) await pub.publish(CHANNEL, message);
}

async function addOnline(robotId) {
  if (pub && robotId) await pub.sadd(ONLINE_SET, robotId);
}

async function removeOnline(robotId) {
  if (pub && robotId) await pub.srem(ONLINE_SET, robotId);
}

async function isOnline(robotId) {
  if (!pub) return null;
  return (await pub.sismember(ONLINE_SET, robotId)) === 1;
}

module.exports = {
  initRedis,
  isEnabled,
  publish,
  addOnline,
  removeOnline,
  isOnline,
  CHANNEL,
  ONLINE_SET,
};
