import { Op } from 'sequelize';
import { Product } from '../models';

export type ProductDTO = {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
};

export type ProductPage = {
  items: ProductDTO[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function toProductDTO(product: Product): ProductDTO {
  return {
    id: product.id,
    name: product.name,
    priceCents: product.priceCents,
    stock: product.stock,
  };
}

/**
 * Lista os produtos em ordem alfabética, com busca opcional por parte do nome
 * e paginação (LIMIT/OFFSET no banco).
 */
export async function listProducts(params: {
  search?: string;
  page: number;
  pageSize: number;
}): Promise<ProductPage> {
  const term = params.search?.trim();
  const { rows, count } = await Product.findAndCountAll({
    where: term ? { name: { [Op.iLike]: `%${term}%` } } : undefined,
    order: [
      ['name', 'ASC'],
      ['id', 'ASC'],
    ],
    limit: params.pageSize,
    offset: (params.page - 1) * params.pageSize,
  });

  return {
    items: rows.map(toProductDTO),
    page: params.page,
    pageSize: params.pageSize,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / params.pageSize)),
  };
}
