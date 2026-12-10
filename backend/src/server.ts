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
