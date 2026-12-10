import { z } from 'zod';

// Query string do GET /products. Tudo chega como texto, por isso o z.coerce (converte para número).
export const listProductsQuerySchema = z.object({
  search: z.string().max(100, { error: 'A busca pode ter no máximo 100 caracteres.' }).optional(),
  page: z.coerce
    .number({ error: 'page deve ser um número.' })
    .int({ error: 'page deve ser um número inteiro.' })
    .min(1, { error: 'page deve ser maior ou igual a 1.' })
    .default(1),
  pageSize: z.coerce
    .number({ error: 'pageSize deve ser um número.' })
    .int({ error: 'pageSize deve ser um número inteiro.' })
    .min(1, { error: 'pageSize deve ser maior ou igual a 1.' })
    .max(100, { error: 'pageSize pode ser no máximo 100.' })
    .default(12),
});
