const env = require('./config/env');
const { pingDatabase, closePool } = require('./config/db');
const app = require('./app');

let server;

async function startServer() {
  try {
    await pingDatabase();
    console.log(`[DB] Connected to MySQL (${env.db.host}:${env.db.port}/${env.db.name})`);
  } catch (error) {
    console.warn(
      `[DB] Warning: Initial MySQL connection check failed (${error.code || error.message}). ` +
        'Ensure MySQL is running and demoData.sql is imported.'
    );
  }

  server = app.listen(env.port, () => {
    console.log(`[Server] SIP Karang Taruna Backend running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      try {
        await closePool();
        console.log('[DB] Connection pool closed.');
      } catch (error) {
        console.error('[DB] Error closing connection pool:', error.message);
      } finally {
        process.exit(0);
      }
    });
  } else {
    await closePool();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
