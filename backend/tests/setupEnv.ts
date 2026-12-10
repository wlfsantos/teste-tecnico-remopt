// Os testes apagam e recriam dados, então usam um banco próprio
// para não mexer nos produtos/compras da aplicação.
process.env.DB_NAME = process.env.DB_NAME_TEST ?? 'mercado_test';
