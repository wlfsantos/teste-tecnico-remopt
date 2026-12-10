import { Op, UniqueConstraintError } from 'sequelize';
import { sequelize } from '../database/connection';
import { AppError } from '../errors/AppError';
import { Order, OrderItem, Product, User } from '../models';
import type { CheckoutInput } from '../validation/orderSchemas';

export type OrderDTO = {
  id: number;
  createdAt: string;
  totalCents: number;
  items: {
    productId: number;
    productName: string;
    quantity: number;
    unitPriceCents: number;
    subtotalCents: number;
  }[];
};

export type StockProblem = {
  productId: number;
  productName: string;
  available: number;
  requested: number;
};

export type CreateOrderResult = { order: OrderDTO; created: boolean };

/**
 * Finaliza uma compra. É TUDO OU NADA:
 * tudo roda dentro de uma transação do PostgreSQL; se qualquer passo lançar erro,
 * o Sequelize faz ROLLBACK e nada é gravado (nem a compra, nem a baixa de estoque).
 *
 * Com idempotencyKey: se essa chave já gerou uma compra deste usuário, devolve a mesma
 * compra (created: false) em vez de comprar de novo.
 */
export async function createOrder(
  userId: number,
  input: CheckoutInput,
  idempotencyKey?: string,
): Promise<CreateOrderResult> {
  // 0. Pedido repetido? Devolve a compra que essa chave já gerou.
  if (idempotencyKey) {
    const existing = await findByIdempotencyKey(userId, idempotencyKey);
    if (existing) return { order: existing, created: false };
  }

  try {
    const order = await placeOrder(userId, input, idempotencyKey);
    return { order, created: true };
  } catch (error) {
    // Dois pedidos com a mesma chave ao mesmo tempo: o índice UNIQUE do banco barra o segundo
    // (com ROLLBACK, então o estoque não muda) e devolvemos a compra do primeiro.
    if (idempotencyKey && error instanceof UniqueConstraintError) {
      const existing = await findByIdempotencyKey(userId, idempotencyKey);
      if (existing) return { order: existing, created: false };
    }
    throw error;
  }
}

async function findByIdempotencyKey(userId: number, idempotencyKey: string) {
  const order = await Order.findOne({ where: { userId, idempotencyKey }, attributes: ['id'] });
  return order ? getOrder(order.id, userId) : null;
}

async function placeOrder(userId: number, input: CheckoutInput, idempotencyKey?: string): Promise<OrderDTO> {
  // 1. Junta itens repetidos (ex.: produto 1 duas vezes vira uma linha só com a soma).
  const requested = new Map<number, number>();
  for (const item of input.items) {
    requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity);
  }
  const productIds = [...requested.keys()].sort((a, b) => a - b);

  const orderId = await sequelize.transaction(async (transaction) => {
    // 2. Busca os produtos com SELECT ... FOR UPDATE.
    //    Isso trava essas linhas até o fim da transação: se outra compra chegar ao mesmo
    //    tempo pedindo o mesmo produto, ela ESPERA esta terminar e depois lê o estoque já
    //    atualizado. Ordenar por id faz todas as compras travarem na mesma ordem (evita deadlock).
    const products = await Product.findAll({
      where: { id: productIds },
      order: [['id', 'ASC']],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    // 3. Todos os produtos existem?
    const foundIds = new Set(products.map((p) => p.id));
    const missingIds = productIds.filter((id) => !foundIds.has(id));
    if (missingIds.length > 0) {
      throw new AppError(404, `Produto não encontrado (id: ${missingIds.join(', ')}).`, {
        missingProductIds: missingIds,
      });
    }

    // 4. Há estoque suficiente para TODOS? Se faltar em qualquer um, recusa a compra inteira.
    const problems: StockProblem[] = products
      .filter((p) => p.stock < requested.get(p.id)!)
      .map((p) => ({
        productId: p.id,
        productName: p.name,
        available: p.stock,
        requested: requested.get(p.id)!,
      }));
    if (problems.length > 0) {
      const text = problems
        .map((p) => `"${p.productName}" (disponível: ${p.available}, pedido: ${p.requested})`)
        .join('; ');
      throw new AppError(409, `Estoque insuficiente para ${text}.`, { products: problems });
    }

    // 5. Calcula o total com os preços do BANCO (não confiamos em preço vindo do frontend).
    //    Tudo em centavos inteiros, então não há erro de arredondamento.
    const totalCents = products.reduce((sum, p) => sum + p.priceCents * requested.get(p.id)!, 0);

    // 6. Registra a compra e os itens, com o nome e o preço unitário deste momento.
    const order = await Order.create({ userId, totalCents, idempotencyKey: idempotencyKey ?? null }, { transaction });
    await OrderItem.bulkCreate(
      products.map((p) => ({
        orderId: order.id,
        productId: p.id,
        productName: p.name,
        quantity: requested.get(p.id)!,
        unitPriceCents: p.priceCents,
      })),
      { transaction },
    );

    // 7. Dá baixa no estoque: UPDATE products SET stock = stock - X WHERE id = ...
    for (const product of products) {
      await product.decrement('stock', { by: requested.get(product.id)!, transaction });
    }

    return order.id;
  });

  // Transação confirmada (COMMIT). Devolve a compra completa.
  return getOrder(orderId, userId);
}

const includeItems = { model: OrderItem, as: 'items' };

function toOrderDTO(order: Order): OrderDTO {
  return {
    id: order.id,
    createdAt: order.createdAt.toISOString(),
    totalCents: order.totalCents,
    items: (order.items ?? []).map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      subtotalCents: item.unitPriceCents * item.quantity,
    })),
  };
}

/** Histórico do usuário: só as compras dele, mais recentes primeiro. */
export async function listOrders(userId: number): Promise<OrderDTO[]> {
  const orders = await Order.findAll({
    where: { userId },
    include: [includeItems],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
      [{ model: OrderItem, as: 'items' }, 'id', 'ASC'],
    ],
  });
  return orders.map(toOrderDTO);
}

/** Uma compra do usuário. Compra de outra pessoa responde 404 (como se não existisse). */
export async function getOrder(id: number, userId: number): Promise<OrderDTO> {
  const order = await Order.findOne({
    where: { id, userId },
    include: [includeItems],
    order: [[{ model: OrderItem, as: 'items' }, 'id', 'ASC']],
  });
  if (!order) throw new AppError(404, `Compra não encontrada (id: ${id}).`);
  return toOrderDTO(order);
}

// ---------------------------------------------------------------------------
// Administração: histórico de compras de TODOS os usuários (só admin chega aqui).
// ---------------------------------------------------------------------------

export type AdminOrderDTO = OrderDTO & {
  customer: { id: number; name: string; email: string };
};

export type AdminOrderPage = {
  items: AdminOrderDTO[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/**
 * Lista as compras de todos os clientes, mais recentes primeiro, com quem comprou.
 * Busca opcional por nome ou e-mail do cliente e paginação (LIMIT/OFFSET).
 *
 * Feito em dois passos de propósito: primeiro pega a página de compras (com o cliente,
 * que é 1 para 1); depois busca os itens só dessas compras. Assim o LIMIT conta compras,
 * e não linhas de itens.
 */
export async function listAllOrders(params: {
  search?: string;
  page: number;
  pageSize: number;
}): Promise<AdminOrderPage> {
  const term = params.search?.trim();
  const userWhere = term
    ? { [Op.or]: [{ name: { [Op.iLike]: `%${term}%` } }, { email: { [Op.iLike]: `%${term}%` } }] }
    : undefined;

  const { rows, count } = await Order.findAndCountAll({
    include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'], where: userWhere, required: true }],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: params.pageSize,
    offset: (params.page - 1) * params.pageSize,
  });

  const items = await OrderItem.findAll({
    where: { orderId: rows.map((order) => order.id) },
    order: [['id', 'ASC']],
  });

  return {
    items: rows.map((order) => {
      order.items = items.filter((item) => item.orderId === order.id);
      return {
        ...toOrderDTO(order),
        customer: { id: order.user!.id, name: order.user!.name, email: order.user!.email },
      };
    }),
    page: params.page,
    pageSize: params.pageSize,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / params.pageSize)),
  };
}
