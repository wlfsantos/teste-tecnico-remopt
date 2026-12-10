import { z } from 'zod';

// Formato esperado no POST /orders:
// { "items": [ { "productId": 1, "quantity": 2 }, ... ] }
// Repare que o frontend NÃO manda preço nem total: isso é calculado no backend.
export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z
          .number({ error: 'productId deve ser um número.' })
          .int({ error: 'productId deve ser um número inteiro.' })
          .positive({ error: 'productId deve ser maior que zero.' }),
        quantity: z
          .number({ error: 'A quantidade deve ser um número.' })
          .int({ error: 'A quantidade deve ser um número inteiro.' })
          .positive({ error: 'A quantidade deve ser maior que zero.' })
          .max(1000, { error: 'A quantidade máxima por item é 1000.' }),
      }),
      { error: 'Envie a lista de itens do carrinho em "items".' },
    )
    .min(1, { error: 'O carrinho está vazio.' })
    .max(100, { error: 'O carrinho pode ter no máximo 100 itens.' }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

// Cabeçalho Idempotency-Key (opcional): um texto curto, normalmente um UUID gerado pelo frontend.
export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1, { error: 'Idempotency-Key não pode ser vazio.' })
  .max(100, { error: 'Idempotency-Key pode ter no máximo 100 caracteres.' })
  .optional();
