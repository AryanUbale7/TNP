import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { publicAnnouncementsRouter } from './modules/announcements/announcements.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { studentsRouter } from './modules/students/students.routes.js';
import { tpoAnnouncementsRouter } from './modules/tpo/tpo.announcements.routes.js';
import { tpoRouter } from './modules/tpo/tpo.routes.js';
import { publicTpoInfoRouter } from './modules/tpo-info/tpo-info.public.routes.js';
import { tpoInfoRouter } from './modules/tpo-info/tpo-info.tpo.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.ALLOWED_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  // Note: Local uploads are intentionally NOT mounted via express.static.
  app.use('/', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/announcements', publicAnnouncementsRouter);
  app.use('/api/v1/students', studentsRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/tpo/announcements', tpoAnnouncementsRouter);
  app.use('/api/v1/tpo', tpoInfoRouter);
  app.use('/api/v1/tpo', tpoRouter);
  app.use('/api/v1', publicTpoInfoRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
