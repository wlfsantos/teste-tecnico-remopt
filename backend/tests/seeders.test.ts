import { sequelize } from '../src/database/connection';
import { up as trocarSenhasVazadas } from '../src/database/seeders/20261210-03-update-sample-passwords';
import { env } from '../src/config/env';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { closeDatabase, resetDatabase, setupTestDatabase, User } from './helpers';

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

const rodarSeed = () =>
  trocarSenhasVazadas({ name: '03', path: '', context: sequelize.getQueryInterface() });

describe('seed que troca as senhas de exemplo vazadas', () => {
  it('troca "cliente123" e "admin123" pelas senhas novas', async () => {
    await User.bulkCreate([
      { name: 'Cliente Exemplo', email: 'cliente@conecta.dev', passwordHash: await hashPassword('cliente123') },
      { name: 'Administrador', email: 'admin@conecta.dev', role: 'admin', passwordHash: await hashPassword('admin123') },
    ]);

    await rodarSeed();

    const cliente = await User.findOne({ where: { email: 'cliente@conecta.dev' } });
    const admin = await User.findOne({ where: { email: 'admin@conecta.dev' } });
    expect(await verifyPassword(env.customerPassword, cliente!.passwordHash)).toBe(true);
    expect(await verifyPassword('cliente123', cliente!.passwordHash)).toBe(false);
    expect(await verifyPassword(env.adminPassword, admin!.passwordHash)).toBe(true);
  });

  it('não mexe em quem já tinha outra senha', async () => {
    await User.create({
      name: 'Administrador',
      email: 'admin@conecta.dev',
      role: 'admin',
      passwordHash: await hashPassword('senha-propria-do-admin'),
    });

    await rodarSeed();

    const admin = await User.findOne({ where: { email: 'admin@conecta.dev' } });
    expect(await verifyPassword('senha-propria-do-admin', admin!.passwordHash)).toBe(true);
  });
});
