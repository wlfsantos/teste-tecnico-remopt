import { Router } from 'express';
import { listProducts } from '../services/productService';

export const productsRouter = Router();

// GET /products?search=wifi
productsRouter.get('/', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  res.json(await listProducts(search));
});
