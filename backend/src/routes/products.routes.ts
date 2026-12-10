import { Router } from 'express';
import { listProducts } from '../services/productService';
import { listProductsQuerySchema } from '../validation/productSchemas';

export const productsRouter = Router();

// GET /products?search=wifi&page=1&pageSize=12
productsRouter.get('/', async (req, res) => {
  const query = listProductsQuerySchema.parse(req.query);
  res.json(await listProducts(query));
});
