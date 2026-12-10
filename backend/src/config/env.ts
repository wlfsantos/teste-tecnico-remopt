// Lê as variáveis de ambiente em um só lugar, com valores padrão para rodar localmente.
export const env = {
  port: Number(process.env.PORT ?? 4000),
  // Pode ser uma lista separada por vírgula (ex.: localhost e o domínio da Vercel).
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',').map((o) => o.trim()),
  // Em produção, DATABASE_URL (ex.: Neon) tem prioridade sobre as variáveis DB_*.
  databaseUrl: process.env.DATABASE_URL,
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    name: process.env.DB_NAME ?? 'mercado',
    user: process.env.DB_USER ?? 'mercado',
    password: process.env.DB_PASSWORD ?? 'mercado',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'segredo-de-desenvolvimento-troque-em-producao',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  // Senha do admin criado pelo seed. Em produção, defina ADMIN_PASSWORD.
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123',
};
