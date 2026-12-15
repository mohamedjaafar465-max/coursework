import app from './app.js';
import { config } from './config/index.js';
import { migrate, closeDatabase } from './database/connection.js';

migrate();

const server = app.listen(config.port, () => {
  console.log(`CampusHub API listening at http://localhost:${config.port}/api`);
  console.log(`SQLite database: ${config.dbPath}`);
});

function shutdown() {
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
