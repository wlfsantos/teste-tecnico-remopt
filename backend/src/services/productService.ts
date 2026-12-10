import { Op } from 'sequelize';
import { AppError } from '../errors/AppError';
import { Product } from '../models';
import type { ProductInput } from '../validation/productSchemas';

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

export async function createProduct(input: ProductInput): Promise<ProductDTO> {
  return toProductDTO(await Product.create(input));
}

export async function updateProduct(id: number, input: ProductInput): Promise<ProductDTO> {
  const product = await Product.findByPk(id);
  if (!product) throw new AppError(404, `Produto não encontrado (id: ${id}).`);
  // Compras em andamento travam a linha do produto (FOR UPDATE); este UPDATE espera elas terminarem.
  await product.update(input);
  return toProductDTO(product);
}
