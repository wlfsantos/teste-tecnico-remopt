import { Order } from './Order';
import { OrderItem } from './OrderItem';
import { Product } from './Product';
import { User } from './User';

// Relacionamentos: uma compra tem vários itens; cada item aponta para um produto.
Order.hasMany(OrderItem, { as: 'items', foreignKey: 'orderId' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });
OrderItem.belongsTo(Product, { foreignKey: 'productId' });
// Cada compra pertence a um usuário.
User.hasMany(Order, { foreignKey: 'userId' });
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export { Order, OrderItem, Product, User };
export type { UserRole } from './User';
