/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Cria o banco de testes (separado do banco da aplicação) antes de tudo.
  globalSetup: '<rootDir>/tests/globalSetup.ts',
  // Aponta a conexão para o banco de testes antes de qualquer import do app.
  setupFiles: ['<rootDir>/tests/setupEnv.ts'],
  testTimeout: 20000,
};
