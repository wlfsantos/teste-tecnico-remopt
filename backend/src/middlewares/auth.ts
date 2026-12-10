import { RequestHandler } from 'express';
import { AppError } from '../errors/AppError';
import type { UserRole } from '../models';
import { verifyToken } from '../services/authService';

export type AuthUser = { id: number; role: UserRole };

// Ensina o TypeScript que req.user pode existir (preenchido pelo requireAuth).
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Exige o cabeçalho "Authorization: Bearer <token>".
 * Sem token ou com token inválido: 401. Com token válido: preenche req.user.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Faça login para continuar.');
  }
  const { userId, role } = verifyToken(token);
  req.user = { id: userId, role };
  next();
};

/** Depois do requireAuth: só deixa passar administradores (senão 403). */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') {
    throw new AppError(403, 'Apenas administradores podem fazer isso.');
  }
  next();
};
