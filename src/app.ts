import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { config } from './config';
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import postRoutes from './routes/post.route';
import storyRoutes from './routes/story.route';
import messageRoutes from './routes/message.route';
import adminRoutes from './routes/admin.routes';
import reportRoutes from './routes/report.route';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

const app = express();

// Disable ETag so clients receive fresh JSON payloads instead of 304 responses
app.disable('etag');

// Security
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS
app.use(cors({
  origin: config.cors.clientUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiter
app.use('/api/auth', rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: 20,
  message: 'Too many auth requests, please try again later.',
}));
app.use('/api', rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(config.cookie.secret));

// Logging
if (config.isDev) app.use(morgan('dev'));

// Static files
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), {
  setHeaders: (res) => { res.set('Cross-Origin-Resource-Policy', 'cross-origin'); },
}));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', service: 'Bartalab API v2', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
