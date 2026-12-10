import { z } from 'zod';

// E-mail sempre em minúsculas e sem espaços, para "Ana@X.com" e "ana@x.com" serem a mesma conta.
const email = z
  .string({ error: 'Informe o e-mail.' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'E-mail inválido.' }).max(160, { error: 'E-mail muito longo.' }));

export const registerSchema = z.object({
  name: z
    .string({ error: 'Informe o nome.' })
    .trim()
    .min(2, { error: 'O nome deve ter pelo menos 2 caracteres.' })
    .max(120, { error: 'O nome pode ter no máximo 120 caracteres.' }),
  email,
  password: z
    .string({ error: 'Informe a senha.' })
    .min(6, { error: 'A senha deve ter pelo menos 6 caracteres.' })
    .max(100, { error: 'A senha pode ter no máximo 100 caracteres.' }),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Informe a senha.' }).min(1, { error: 'Informe a senha.' }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
