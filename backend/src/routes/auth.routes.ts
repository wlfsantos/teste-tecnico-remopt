import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { getUser, login, register } from '../services/authService';
import { loginSchema, registerSchema } from '../validation/authSchemas';

export const authRouter = Router();

// POST /auth/register -> cria conta de cliente e já devolve o token
authRouter.post('/register', async (req, res) => {
  const input = registerSchema.parse(req.body ?? {});
  res.status(201).json(await register(input));
});

// POST /auth/login -> { token, user }
authRouter.post('/login', async (req, res) => {
  const input = loginSchema.parse(req.body ?? {});
  res.json(await login(input));
});

// GET /auth/me -> dados do usuário dono do token
authRouter.get('/me', requireAuth, async (req, res) => {
  res.json(await getUser(req.user!.id));
});
