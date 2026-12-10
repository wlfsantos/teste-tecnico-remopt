import { QueryInterface } from 'sequelize';
import type { MigrationFn } from 'umzug';
import { env } from '../../config/env';
import { hashPassword } from '../../utils/password';

// Usuários de exemplo: um administrador (gerencia produtos) e um cliente.
export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  const now = new Date();
  await queryInterface.bulkInsert('users', [
    {
      name: 'Administrador',
      email: 'admin@conecta.dev',
      password_hash: await hashPassword(env.adminPassword),
      role: 'admin',
      created_at: now,
      updated_at: now,
    },
    {
      name: 'Cliente Exemplo',
      email: 'cliente@conecta.dev',
      password_hash: await hashPassword(env.customerPassword),
      role: 'customer',
      created_at: now,
      updated_at: now,
    },
  ]);
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.bulkDelete('users', { email: ['admin@conecta.dev', 'cliente@conecta.dev'] });
};
