import mongoose from 'mongoose';
import app from './app.js';
import config from './config/index.js';
import connectDB from './config/db.js';
import { seedCategories, seedAdmin, seedSettings } from './seed.js';

const start = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error('[Server] Startup aborted: MongoDB Atlas connection is required.');
    process.exit(1);
  }

  try {
    await seedCategories();
    await seedAdmin();
    await seedSettings();
  } catch (err) {
    console.error('[Server] Seed error:', err.message);
  }

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(`[Server] RozWork API running on http://0.0.0.0:${config.port} (${config.env})`);
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Server] ${signal} received; shutting down gracefully.`);

    const timeout = setTimeout(() => {
      console.error('[Server] Graceful shutdown timed out.');
      process.exit(1);
    }, 10000);
    timeout.unref();

    server.close(async (err) => {
      if (err) {
        console.error('[Server] HTTP shutdown failed:', err.message);
        process.exitCode = 1;
      }
      try {
        await mongoose.disconnect();
        console.log('[DB] MongoDB disconnected cleanly.');
      } catch (disconnectError) {
        console.error('[Server] MongoDB disconnect failed:', disconnectError.message);
        process.exitCode = 1;
      } finally {
        clearTimeout(timeout);
        process.exit(process.exitCode || 0);
      }
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  server.on('error', (err) => {
    if (err?.code === 'EADDRINUSE') {
      console.error(`[Server] Port ${config.port} is already in use.`);
      process.exit(1);
    }
    console.error('[Server] Fatal server error:', err);
    process.exit(1);
  });
};

start().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
