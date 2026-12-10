import jwt, { SignOptions } from 'jsonwebtoken';
import { UniqueConstraintError } from 'sequelize';
import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import { User, UserRole } from '../models';
import { hashPassword, verifyPassword } from '../utils/password';
import type { LoginInput, RegisterInput } from '../validation/authSchemas';

export type UserDTO = { id: number; name: string; email: string; role: UserRole };
export type AuthResult = { token: string; user: UserDTO };

/** Dados que vão dentro do token. "sub" (subject) é o padrão do JWT para o id do usuário. */
type TokenPayload = { sub: string; role: UserRole };

export function toUserDTO(user: User): UserDTO {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Gera o token JWT: um texto assinado com o segredo do servidor, que o frontend manda em cada requisição. */
export function signToken(user: { id: number; role: UserRole }): string {
  const payload: TokenPayload = { sub: String(user.id), role: user.role };
  return jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn as SignOptions['expiresIn'] });
}

/** Confere a assinatura e a validade do token. Lança erro 401 se for inválido. */
export function verifyToken(token: string): { userId: number; role: UserRole } {
  try {
    const payload = jwt.verify(token, env.jwt.secret) as unknown as TokenPayload;
    return { userId: Number(payload.sub), role: payload.role };
  } catch {
    throw new AppError(401, 'Sessão inválida ou expirada. Entre novamente.');
  }
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  try {
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: 'customer', // ninguém vira admin pelo cadastro
    });
    return { token: signToken(user), user: toUserDTO(user) };
  } catch (error) {
    // O banco tem UNIQUE no e-mail: se já existir, cai aqui (vale até para dois cadastros simultâneos).
    if (error instanceof UniqueConstraintError) {
      throw new AppError(409, 'Já existe uma conta com este e-mail.');
    }
    throw error;
  }
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ where: { email: input.email } });
  // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails têm conta.
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw new AppError(401, 'E-mail ou senha incorretos.');
  }
  return { token: signToken(user), user: toUserDTO(user) };
}

export async function getUser(id: number): Promise<UserDTO> {
  const user = await User.findByPk(id);
  if (!user) throw new AppError(401, 'Usuário não encontrado. Entre novamente.');
  return toUserDTO(user);
}
