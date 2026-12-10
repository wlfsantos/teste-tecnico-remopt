import { Router } from 'express';
import { AppError } from '../errors/AppError';
import { createOrder, getOrder, listOrders } from '../services/orderService';
import { checkoutSchema } from '../validation/orderSchemas';

export const ordersRouter = Router();

// GET /orders -> histórico de compras
ordersRouter.get('/', async (_req, res) => {
  res.json(await listOrders());
});

// GET /orders/:id -> uma compra
ordersRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'Id de compra inválido.');
  res.json(await getOrder(id));
});

// POST /orders -> finaliza a compra
// Se a validação falhar, o parse lança ZodError e o middleware de erros responde 400.
ordersRouter.post('/', async (req, res) => {
  const input = checkoutSchema.parse(req.body ?? {});
  const order = await createOrder(input);
  res.status(201).json(order);
});
