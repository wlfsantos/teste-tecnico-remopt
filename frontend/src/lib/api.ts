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

/** Compra vista pelo administrador: inclui quem comprou. */
export type AdminOrder = Order & { customer: { id: number; name: string; email: string } };

export type AdminOrderPage = {
  items: AdminOrder[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type User = { id: number; name: string; email: string; role: 'customer' | 'admin' };
export type AuthResult = { token: string; user: User };

/** Dados do formulário de produto (administração). */
export type ProductInput = { name: string; priceCents: number; stock: number };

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

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string | null; // token JWT do usuário logado
  headers?: Record<string, string>;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options.headers };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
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
  // Produtos (públicos)
  listProducts: ({ search, page, pageSize }: ProductQuery) => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search.trim()) params.set('search', search.trim());
    return request<ProductPage>(`/products?${params}`);
  },

  // Produtos (só administrador)
  createProduct: (token: string, product: ProductInput) =>
    request<Product>('/products', { method: 'POST', body: product, token }),
  updateProduct: (token: string, id: number, product: ProductInput) =>
    request<Product>(`/products/${id}`, { method: 'PUT', body: product, token }),

  // Compras de todos os clientes (só administrador). search = nome ou e-mail do cliente.
  listAllOrders: (token: string, { search, page, pageSize }: ProductQuery) => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search.trim()) params.set('search', search.trim());
    return request<AdminOrderPage>(`/admin/orders?${params}`, { token });
  },

  // Conta
  register: (input: { name: string; email: string; password: string }) =>
    request<AuthResult>('/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) =>
    request<AuthResult>('/auth/login', { method: 'POST', body: input }),

  // Compras (exigem login)
  listOrders: (token: string) => request<Order[]>('/orders', { token }),
  createOrder: (token: string, items: CheckoutItem[], idempotencyKey: string) =>
    request<Order>('/orders', {
      method: 'POST',
      body: { items },
      token,
      // Mesma chave = mesma compra: se o pedido for reenviado, o backend não cria outra.
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
};
