import { QueryInterface, QueryTypes } from 'sequelize';
import type { MigrationFn } from 'umzug';
import { env } from '../../config/env';
import { hashPassword, verifyPassword } from '../../utils/password';

// As primeiras senhas de exemplo ("admin123" e "cliente123") aparecem em listas de senhas vazadas,
// e o navegador mostrava um aviso ao entrar. Este seed troca essas senhas nos bancos que já
// existiam (o seed 02 já roda com as novas em bancos novos).
// Só troca quem AINDA usa a senha antiga: uma senha que alguém já mudou continua como está.
const oldPasswords: Record<string, { old: string; next: () => string }> = {
  'admin@conecta.dev': { old: 'admin123', next: () => env.adminPassword },
  'cliente@conecta.dev': { old: 'cliente123', next: () => env.customerPassword },
};

export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  const sequelize = queryInterface.sequelize;
  for (const [email, { old, next }] of Object.entries(oldPasswords)) {
    const [user] = await sequelize.query<{ id: number; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE email = :email',
      { replacements: { email }, type: QueryTypes.SELECT },
    );
    if (user && (await verifyPassword(old, user.password_hash))) {
      await sequelize.query('UPDATE users SET password_hash = :hash, updated_at = NOW() WHERE id = :id', {
        replacements: { hash: await hashPassword(next()), id: user.id },
      });
    }
  }
};

// Não volta para as senhas vazadas.
export const down: MigrationFn<QueryInterface> = async () => {};
