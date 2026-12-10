import { DataTypes, QueryInterface } from 'sequelize';
import type { MigrationFn } from 'umzug';

export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.createTable('products', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    price_cents: { type: DataTypes.INTEGER, allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });

  // Última linha de defesa: o próprio banco recusa estoque ou preço negativo,
  // mesmo que algum bug no código tente gravar esse valor.
  await queryInterface.sequelize.query(`
    ALTER TABLE products
      ADD CONSTRAINT products_stock_non_negative CHECK (stock >= 0),
      ADD CONSTRAINT products_price_non_negative CHECK (price_cents >= 0);
  `);
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.dropTable('products');
};
