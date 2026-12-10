import { createApp } from './app';
import { env } from './config/env';
import { sequelize } from './database/connection';
import { setupDatabase } from './database/migrator';

/** Tenta conectar algumas vezes, porque o Postgres pode demorar a aceitar conexões. */
async function waitForDatabase(attempts = 10) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await sequelize.authenticate();
      return;
    } catch (error) {
      if (i === attempts) throw error;
      console.log(`Banco ainda não respondeu (tentativa ${i}/${attempts}). Tentando de novo...`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function main() {
  // Em produção, o segredo do JWT precisa vir do ambiente (senão qualquer um forjaria tokens).
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
    throw new Error('Defina a variável JWT_SECRET em produção.');
  }
  await waitForDatabase();
  await setupDatabase({ seed: true });

  createApp().listen(env.port, () => {
    console.log(`API rodando em http://localhost:${env.port}`);
  });
}

main().catch((error) => {
  console.error('Falha ao iniciar a API:', error);
  process.exit(1);
});
