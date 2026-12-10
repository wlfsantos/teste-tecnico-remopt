import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (password: string, salt: string, keylen: number) => Promise<Buffer>;

/**
 * Nunca guardamos a senha em si, só um "hash" dela.
 * scrypt é um algoritmo lento de propósito (dificulta ataque de força bruta) e já vem no Node.
 * Formato salvo: "salt:hash", ambos em hexadecimal.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, salt, expected.length);
  // Comparação em tempo constante (não vaza quantos caracteres bateram).
  return timingSafeEqual(actual, expected);
}
