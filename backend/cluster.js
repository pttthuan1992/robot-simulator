'use strict';
const cluster = require('node:cluster');
const os = require('node:os');

const MAX_WORKERS = 4;
const WORKERS = Math.min(
  parseInt(process.env.WORKERS ?? String(os.cpus().length), 10),
  MAX_WORKERS
);

if (cluster.isPrimary) {
  console.log(`[cluster] Primary ${process.pid} — spawning ${WORKERS} worker(s)`);

  for (let i = 0; i < WORKERS; i++) cluster.fork();

  // Track rapid restarts so a worker that keeps crashing on startup does not
  // respawn in a tight loop and peg the CPU. Back off progressively instead.
  const RESTART_WINDOW_MS = 10_000;
  const MAX_RESTARTS = 5;
  let restarts = [];

  cluster.on('exit', (worker, code, signal) => {
    const now = Date.now();
    restarts = restarts.filter((t) => now - t < RESTART_WINDOW_MS);
    restarts.push(now);

    if (restarts.length > MAX_RESTARTS) {
      console.error(
        `[cluster] Worker ${worker.process.pid} crashed ${restarts.length} times in ` +
        `${RESTART_WINDOW_MS / 1000}s. Stopping respawn to avoid a crash loop. ` +
        `Fix the underlying error and restart.`
      );
      return;
    }

    const delay = Math.min(1000 * restarts.length, 5000);
    console.warn(
      `[cluster] Worker ${worker.process.pid} exited (${signal ?? code}). ` +
      `Respawning in ${delay}ms...`
    );
    setTimeout(() => cluster.fork(), delay);
  });
} else {
  // uWebSockets.js binds its listen socket natively and does NOT participate in
  // Node's cluster round-robin handle sharing. When NODE_UNIQUE_ID is set (which
  // the cluster module does for every worker), Node intercepts `.listen()` and
  // routes it through the primary via IPC, which makes uWS's native listen fail
  // ("Failed to listen on port ..."). Deleting the flag lets each worker bind the
  // port directly; uWS enables SO_REUSEPORT so the kernel load-balances all
  // workers across the same port.
  delete process.env.NODE_UNIQUE_ID;
  require('./app.js');
}
