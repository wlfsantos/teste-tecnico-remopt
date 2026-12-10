import { Router } from 'express';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { listAllOrders } from '../services/orderService';
import { listAllOrdersQuerySchema } from '../validation/orderSchemas';

export const adminRouter = Router();

// Tudo aqui exige login (401 sem token) e papel de administrador (403 para cliente).
adminRouter.use(requireAuth, requireAdmin);

// GET /admin/orders?search=ana&page=1&pageSize=10 -> compras de TODOS os clientes
adminRouter.get('/orders', async (req, res) => {
  const query = listAllOrdersQuerySchema.parse(req.query);
  res.json(await listAllOrders(query));
});
