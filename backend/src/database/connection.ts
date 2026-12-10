import { Options, Sequelize } from 'sequelize';
import { env } from '../config/env';

const options: Options = { dialect: 'postgres', logging: false };

// Uma única instância do Sequelize, compartilhada por toda a aplicação.
// Local/Docker: usa DB_HOST, DB_NAME etc. Deploy: usa DATABASE_URL com SSL.
export const sequelize = env.databaseUrl
  ? new Sequelize(env.databaseUrl, {
      ...options,
      dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
    })
  : new Sequelize(env.db.name, env.db.user, env.db.password, {
      ...options,
      host: env.db.host,
      port: env.db.port,
    });
