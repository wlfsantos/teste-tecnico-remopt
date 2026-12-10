import { DataTypes, QueryInterface } from 'sequelize';
import type { MigrationFn } from 'umzug';

// Chave de idempotência: o frontend manda um identificador único por tentativa de compra.
// Se o mesmo pedido chegar duas vezes (duplo clique, nova tentativa de rede), não vira duas compras.
export const up: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.addColumn('orders', 'idempotency_key', {
    type: DataTypes.STRING(100),
    allowNull: true,
  });
  // A mesma chave só pode existir uma vez por usuário. O banco garante isso,
  // inclusive quando os dois pedidos repetidos chegam ao mesmo tempo.
  await queryInterface.addIndex('orders', ['user_id', 'idempotency_key'], {
    unique: true,
    name: 'orders_user_idempotency_key_unique',
  });
};

export const down: MigrationFn<QueryInterface> = async ({ context: queryInterface }) => {
  await queryInterface.removeIndex('orders', 'orders_user_idempotency_key_unique');
  await queryInterface.removeColumn('orders', 'idempotency_key');
};
