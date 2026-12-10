import { DataTypes, QueryInterface } from 'sequelize';
import type { MigrationFn } from 'umzug';

// Guarda o nome do produto no item da compra (como já fazemos com o preço),
// para o histórico não mudar se o produto for renomeado depois.
export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.addColumn('order_items', 'product_name', {
    type: DataTypes.STRING(120),
    allowNull: true,
  });
  // Preenche os itens que já existiam com o nome atual do produto.
  await queryInterface.sequelize.query(`
    UPDATE order_items oi SET product_name = p.name FROM products p WHERE p.id = oi.product_id;
  `);
  await queryInterface.changeColumn('order_items', 'product_name', {
    type: DataTypes.STRING(120),
    allowNull: false,
  });
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.removeColumn('order_items', 'product_name');
};
