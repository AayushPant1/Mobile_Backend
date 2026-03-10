import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './app';
import { config } from './config';
import { connectDB } from './database/mongodb';
import { initializeSocket } from './socket/socket.handler';

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: config.cors.clientUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
});

initializeSocket(io);

const start = async (): Promise<void> => {
  await connectDB();

  httpServer.listen(config.port, () => {
    console.log(`
╔══════════════════════════════════════════╗
║         🚀 BARTALAB SERVER v2.0          ║
╠══════════════════════════════════════════╣
║  HTTP:   http://localhost:${config.port}          ║
║  WS:     ws://localhost:${config.port}            ║
║  Env:    ${config.nodeEnv.padEnd(32)}  ║
╚══════════════════════════════════════════╝
    `);
  });
};

process.on('uncaughtException', (err) => { console.error('Uncaught Exception:', err); process.exit(1); });
process.on('unhandledRejection', (reason) => { console.error('Unhandled Rejection:', reason); process.exit(1); });
process.on('SIGTERM', () => { console.log('Shutting down...'); httpServer.close(() => process.exit(0)); });

start();