import http from 'http';
import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import { connectDB } from './config/db.js';
import { seedMongoDatabase } from './config/seedMongo.js';
import { initializeSockets } from './sockets/index.js';

process.on('uncaughtException', (err) => {
  console.error('[CHESSVERSE Process UncaughtException]', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[CHESSVERSE Process UnhandledRejection]', reason);
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  // Connect to database (or resilient fallback store)
  const connected = await connectDB();
  if (connected) {
    await seedMongoDatabase();
  }

  // Create HTTP server
  const httpServer = http.createServer(app);

  // Initialize Socket.IO
  const io = initializeSockets(httpServer);
  app.set('io', io);

  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ [PORT IN USE] Port ${PORT} is already in use by another running instance.`);
      console.error(`👉 Close any other running terminal window or run: npx kill-port ${PORT}\n`);
      process.exit(1);
    }
  });

  httpServer.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`⚔️  CHESSVERSE Engine Online on Port ${PORT}`);
    console.log(`📡 Real-Time Socket.IO: Activated`);
    console.log(`♟️  Every move tells a story.`);
    console.log(`===============================================`);
    // Nodemon reload trigger
  });

  return { httpServer, io };
}

startServer().catch((err) => {
  console.error('Failed to start CHESSVERSE server:', err);
  process.exit(1);
});
