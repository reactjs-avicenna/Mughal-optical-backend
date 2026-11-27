import { createApp } from './app';
import env from '../config/env.cjs';
import { database } from './config/database';
import { logger } from './config/logger';

async function start() {
  // Only verify connectivity. Schema changes are explicit CLI operations.
  await database.authenticate();
  const server = createApp().listen(env.PORT, env.HOST, () => {
    logger.info({ host: env.HOST, port: env.PORT }, 'Backend started');
  });

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(() => {
      void database
        .close()
        .then(() => {
          clearTimeout(timeout);
        })
        .catch((error: unknown) => {
          logger.error({ err: error }, 'Database shutdown failed');
          process.exitCode = 1;
        });
    });
  };

  server.on('error', (error) => {
    logger.error({ err: error }, 'HTTP server failed');
    process.exitCode = 1;
    shutdown();
  });
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

void start().catch(async (error: unknown) => {
  logger.error({ err: error }, 'Backend startup failed; check MySQL configuration');
  await database.close();
  process.exitCode = 1;
});
