import { createApp } from './app.js';
import { closeDatabase, getDatabase } from '../database/connection.js';

const PORT = Number(process.env.DEVPILOT_API_PORT || process.env.PORT || 3001);

async function startServer() {
  // Initialize SQLite & run migrations at startup
  await getDatabase();
  const app = createApp();

  const server = app.listen(PORT, () => {
    console.log(`DevPilot API server listening on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start DevPilot API server:', err);
  closeDatabase();
  process.exit(1);
});
