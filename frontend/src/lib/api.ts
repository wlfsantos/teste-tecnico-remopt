// Tipos e chamadas HTTP para a API do backend.

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export type Product = {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
};

export type ProductPage = {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ProductQuery = { search: string; page: number; pageSize: number };

export type OrderItem = {
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
};

export type Order = {
  id: number;
  createdAt: string;
  totalCents: number;
  items: OrderItem[];
};

/** O que o frontend manda para finalizar a compra: só ids e quantidades, nunca preços. */
export type CheckoutItem = { productId: number; quantity: number };

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Não foi possível conectar à API. Verifique se o backend está rodando.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // A API sempre responde erros no formato { error: "mensagem" }.
    throw new ApiError(data?.error ?? `Erro inesperado (${response.status}).`, response.status);
  }
  return data as T;
}

export const api = {
  listProducts: ({ search, page, pageSize }: ProductQuery) => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search.trim()) params.set('search', search.trim());
    return request<ProductPage>(`/products?${params}`);
  },
  listOrders: () => request<Order[]>('/orders'),
  createOrder: (items: CheckoutItem[]) =>
    request<Order>('/orders', { method: 'POST', body: JSON.stringify({ items }) }),
};
