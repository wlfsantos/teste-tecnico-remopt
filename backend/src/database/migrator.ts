import { QueryInterface } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './connection';

// Umzug é a biblioteca de migrações usada por baixo do sequelize-cli.
// Usamos direto no código para rodar as migrações sozinhas quando a API sobe.
// O padrão aceita .ts (testes e dev) e .js (código compilado no Docker).
function createRunner(folder: string, tableName: string) {
  return new Umzug<QueryInterface>({
    migrations: {
      glob: [`${folder}/*.{js,ts}`, { cwd: __dirname, ignore: ['**/*.d.ts'] }],
      // Tira a extensão do nome, para o registro ser igual rodando .ts ou .js.
      resolve: ({ name, path: filePath, context }) => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const file = require(filePath!);
        const cleanName = name.replace(/\.(js|ts)$/, '');
        return {
          name: cleanName,
          up: () => file.up({ name: cleanName, path: filePath, context }),
          down: () => file.down?.({ name: cleanName, path: filePath, context }),
        };
      },
    },
    context: sequelize.getQueryInterface(),
    // Guarda no banco quais arquivos já rodaram, para não rodar de novo.
    storage: new SequelizeStorage({ sequelize, tableName }),
    logger: undefined,
  });
}

export const migrator = createRunner('migrations', 'SequelizeMeta');
export const seeder = createRunner('seeders', 'SequelizeData');

/** Cria/atualiza as tabelas e insere os dados de exemplo (só na primeira vez). */
export async function setupDatabase(options: { seed: boolean } = { seed: true }) {
  const migrations = await migrator.up();
  if (migrations.length) {
    console.log(`Migrações aplicadas: ${migrations.map((m) => m.name).join(', ')}`);
  }
  if (options.seed) {
    const seeds = await seeder.up();
    if (seeds.length) console.log(`Seeds aplicados: ${seeds.map((s) => s.name).join(', ')}`);
  }
}
