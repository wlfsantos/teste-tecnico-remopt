import { Op } from 'sequelize';
import { Product } from '../models';

export type ProductDTO = {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
};

export function toProductDTO(product: Product): ProductDTO {
  return {
    id: product.id,
    name: product.name,
    priceCents: product.priceCents,
    stock: product.stock,
  };
}

/** Lista os produtos em ordem alfabética, com busca opcional por parte do nome. */
export async function listProducts(search?: string): Promise<ProductDTO[]> {
  const term = search?.trim();
  const products = await Product.findAll({
    where: term ? { name: { [Op.iLike]: `%${term}%` } } : undefined,
    order: [['name', 'ASC']],
  });
  return products.map(toProductDTO);
}
