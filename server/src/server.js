import cluster from 'node:cluster';
import os from 'node:os';
import env from '#config/env';
import logger from '#config/logger';

// Production: one worker per CPU core. Development: single process (watch mode friendly).
const workerCount = env.CLUSTER_WORKERS ?? (env.isProd ? os.availableParallelism() : 1);

if (workerCount > 1 && cluster.isPrimary) {
  logger.info({ workerCount, pid: process.pid }, 'primary started');
  let shuttingDown = false;
  const crashes = [];

  for (let i = 0; i < workerCount; i++) cluster.fork();

  cluster.on('exit', (worker, code, signal) => {
    if (shuttingDown) return;
    logger.warn({ pid: worker.process.pid, code, signal }, 'worker died, restarting');

    // crash-loop guard
    const now = Date.now();
    crashes.push(now);
    while (crashes.length && now - crashes[0] > 60_000) crashes.shift();
    if (crashes.length > workerCount * 5) {
      logger.fatal('workers are crash-looping, exiting');
      process.exit(1);
    }
    setTimeout(() => cluster.fork(), 1000);
  });

  const stop = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'primary shutting down');
    for (const w of Object.values(cluster.workers)) w?.process.kill('SIGTERM');
    const poll = setInterval(() => {
      if (Object.keys(cluster.workers).length === 0) {
        clearInterval(poll);
        process.exit(0);
      }
    }, 200);
    setTimeout(() => process.exit(1), 15_000).unref();
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));
} else {
  const { startWorker } = await import('#src/worker');
  await startWorker();
}
