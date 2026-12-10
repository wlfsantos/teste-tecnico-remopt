import { Router } from 'express';
import { AppError } from '../errors/AppError';
import { requireAuth } from '../middlewares/auth';
import { createOrder, getOrder, listOrders } from '../services/orderService';
import { checkoutSchema } from '../validation/orderSchemas';

export const ordersRouter = Router();

// Todas as rotas de compra exigem login: cada pessoa só vê e cria as próprias compras.
ordersRouter.use(requireAuth);

// GET /orders -> histórico de compras do usuário logado
ordersRouter.get('/', async (req, res) => {
  res.json(await listOrders(req.user!.id));
});

// GET /orders/:id -> uma compra
ordersRouter.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'Id de compra inválido.');
  res.json(await getOrder(id, req.user!.id));
});

// POST /orders -> finaliza a compra
// Se a validação falhar, o parse lança ZodError e o middleware de erros responde 400.
ordersRouter.post('/', async (req, res) => {
  const input = checkoutSchema.parse(req.body ?? {});
  const order = await createOrder(req.user!.id, input);
  res.status(201).json(order);
});
