import { Router } from 'express';
import { AppError } from '../errors/AppError';
import { requireAdmin, requireAuth } from '../middlewares/auth';
import { createProduct, listProducts, updateProduct } from '../services/productService';
import { listProductsQuerySchema, productInputSchema } from '../validation/productSchemas';

export const productsRouter = Router();

// GET /products?search=wifi&page=1&pageSize=12 (público)
productsRouter.get('/', async (req, res) => {
  const query = listProductsQuerySchema.parse(req.query);
  res.json(await listProducts(query));
});

// POST /products -> cadastra produto (só administrador)
productsRouter.post('/', requireAuth, requireAdmin, async (req, res) => {
  const input = productInputSchema.parse(req.body ?? {});
  res.status(201).json(await createProduct(input));
});

// PUT /products/:id -> edita nome, preço e estoque (só administrador)
productsRouter.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'Id de produto inválido.');
  const input = productInputSchema.parse(req.body ?? {});
  res.json(await updateProduct(id, input));
});
