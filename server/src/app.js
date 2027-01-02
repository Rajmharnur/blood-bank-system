import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRoutes from './modules/auth/auth.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import mapRoutes from './modules/map/map.routes.js';
import certificateRoutes from './modules/certificates/certificate.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import bloodBankRoutes from './modules/bloodBank/bloodBank.routes.js';
import hospitalRoutes from './modules/hospital/hospital.routes.js';
import donorRoutes from './modules/donor/donor.routes.js';
import requestRoutes from './modules/requests/request.routes.js';
import searchRoutes from './modules/search/search.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl.split(',').map((u) => u.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'bloodconnect-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/map', mapRoutes);
  app.use('/api/certificates', certificateRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/blood-bank', bloodBankRoutes);
  app.use('/api/hospital', hospitalRoutes);
  app.use('/api/donor', donorRoutes);
  app.use('/api/requests', requestRoutes);
  app.use('/api/search', searchRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
