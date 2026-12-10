import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { adminRouter } from './routes/admin.routes';
import { authRouter } from './routes/auth.routes';
import { ordersRouter } from './routes/orders.routes';
import { productsRouter } from './routes/products.routes';

/**
 * Monta o app Express sem abrir porta.
 * Separar isso do server.ts permite que os testes usem o app direto com o supertest.
 */
export function createApp() {
  const app = express();

  app.use(cors({ origin: env.corsOrigins }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/auth', authRouter);
  app.use('/products', productsRouter);
  app.use('/orders', ordersRouter);
  app.use('/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
