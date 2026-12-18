import http from 'http';
import { createApp } from './app.js';
import { env, validateEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createSocketServer } from './sockets/socketServer.js';
import { stopAllSimulations } from './services/simulationService.js';
import { logger } from './utils/logger.js';

async function startServer() {
  const envCheck = validateEnv();
  envCheck.warnings.forEach((w) => logger.warn(w));

  if (!envCheck.valid) {
    envCheck.errors.forEach((e) => logger.error(e));
    process.exit(1);
  }

  await connectDatabase();

  const app = createApp();
  const server = http.createServer(app);
  createSocketServer(server);

  server.listen(env.port, () => {
    logger.info(`CampusShuttle server listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`);
    stopAllSimulations();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
