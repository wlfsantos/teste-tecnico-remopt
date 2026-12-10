import { Client } from 'pg';

/** Cria o banco de testes, caso ainda não exista. Roda uma vez antes de todos os testes. */
export default async function globalSetup() {
  const testDb = process.env.DB_NAME_TEST ?? 'mercado_test';
  const client = new Client({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER ?? 'mercado',
    password: process.env.DB_PASSWORD ?? 'mercado',
    database: 'postgres',
  });
  await client.connect();
  const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDb]);
  if (!rowCount) {
    await client.query(`CREATE DATABASE "${testDb}"`);
  }
  await client.end();
}
