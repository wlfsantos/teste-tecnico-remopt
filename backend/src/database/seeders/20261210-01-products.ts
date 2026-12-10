import { QueryInterface } from 'sequelize';
import type { MigrationFn } from 'umzug';

// Produtos de exemplo: uma lojinha de tecnologia e conectividade do dia a dia.
// Preços em centavos (ex.: 18990 = R$ 189,90). Estoques variados e dois esgotados.
export const products = [
  { name: 'Roteador Wi-Fi 6 Dual Band', price_cents: 34990, stock: 8 },
  { name: 'Chip 5G pré-pago', price_cents: 1000, stock: 50 },
  { name: 'Repetidor de sinal Wi-Fi', price_cents: 12990, stock: 5 },
  { name: 'Cabo de rede Cat6 (5 m)', price_cents: 2990, stock: 30 },
  { name: 'Carregador USB-C 20W', price_cents: 7990, stock: 15 },
  { name: 'Cabo USB-C para USB-C (1 m)', price_cents: 3490, stock: 25 },
  { name: 'Fone de ouvido Bluetooth', price_cents: 18990, stock: 3 },
  { name: 'Power bank 10.000 mAh', price_cents: 14990, stock: 6 },
  { name: 'Adaptador Wi-Fi USB', price_cents: 6990, stock: 0 },
  { name: 'Switch de rede 5 portas', price_cents: 11990, stock: 4 },
  { name: 'Suporte veicular para celular', price_cents: 4590, stock: 12 },
  { name: 'Modem 4G portátil', price_cents: 27990, stock: 0 },
];

export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  const now = new Date();
  await queryInterface.bulkInsert(
    'products',
    products.map((p) => ({ ...p, created_at: now, updated_at: now })),
  );
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.bulkDelete('products', {});
};
