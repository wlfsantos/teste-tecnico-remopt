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

// Corpo do POST/PUT /products (administração). Preço em centavos, como no resto da API.
export const productInputSchema = z.object({
  name: z
    .string({ error: 'Informe o nome do produto.' })
    .trim()
    .min(2, { error: 'O nome deve ter pelo menos 2 caracteres.' })
    .max(120, { error: 'O nome pode ter no máximo 120 caracteres.' }),
  priceCents: z
    .number({ error: 'O preço deve ser um número (em centavos).' })
    .int({ error: 'O preço deve ser em centavos inteiros.' })
    .min(0, { error: 'O preço não pode ser negativo.' })
    .max(10_000_000, { error: 'O preço máximo é R$ 100.000,00.' }),
  stock: z
    .number({ error: 'O estoque deve ser um número.' })
    .int({ error: 'O estoque deve ser um número inteiro.' })
    .min(0, { error: 'O estoque não pode ser negativo.' })
    .max(100_000, { error: 'O estoque máximo é 100.000.' }),
});

export type ProductInput = z.infer<typeof productInputSchema>;
