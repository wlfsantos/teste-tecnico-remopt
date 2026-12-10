import { Sequelize } from 'sequelize';
import { env } from '../config/env';

// Uma única instância do Sequelize, compartilhada por toda a aplicação.
export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'postgres',
  logging: false,
});
