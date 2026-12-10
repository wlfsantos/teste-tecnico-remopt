import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../database/connection';
import type { Order } from './Order';
import type { Product } from './Product';

/**
 * Item de uma compra. Guarda o nome e o preço unitário do momento da compra,
 * assim o histórico não muda se o produto for renomeado ou mudar de preço depois.
 */
export class OrderItem extends Model<InferAttributes<OrderItem>, InferCreationAttributes<OrderItem>> {
  declare id: CreationOptional<number>;
  declare orderId: ForeignKey<Order['id']>;
  declare productId: ForeignKey<Product['id']>;
  declare productName: string;
  declare quantity: number;
  declare unitPriceCents: number;
}

OrderItem.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    productName: { type: DataTypes.STRING(120), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    unitPriceCents: { type: DataTypes.INTEGER, allowNull: false },
  },
  { sequelize, tableName: 'order_items', underscored: true, timestamps: false },
);
