import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Product } from '@/lib/api';
import { fetchProducts } from './productsSlice';

/**
 * O carrinho vive só no frontend (Redux + localStorage).
 * Guardamos preço e estoque do produto para mostrar subtotal e limitar a quantidade,
 * mas na hora de comprar o backend recalcula tudo com os dados do banco.
 */
export type CartItem = {
  productId: number;
  name: string;
  priceCents: number;
  stock: number;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  // Chave de idempotência da próxima compra. Muda sempre que o carrinho muda.
  checkoutKey: string | null;
};

const initialState: CartState = { items: [], checkoutKey: null };

function newKey() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** Mantém a quantidade entre 1 e o estoque disponível. */
function clamp(quantity: number, stock: number) {
  return Math.max(1, Math.min(Math.floor(quantity), stock));
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addItem(state, action: PayloadAction<{ product: Product; quantity: number }>) {
      const { product, quantity } = action.payload;
      if (product.stock <= 0 || quantity <= 0) return; // esgotado não entra no carrinho
      state.checkoutKey = null;

      const existing = state.items.find((i) => i.productId === product.id);
      if (existing) {
        existing.stock = product.stock;
        existing.priceCents = product.priceCents;
        existing.quantity = clamp(existing.quantity + quantity, product.stock);
      } else {
        state.items.push({
          productId: product.id,
          name: product.name,
          priceCents: product.priceCents,
          stock: product.stock,
          quantity: clamp(quantity, product.stock),
        });
      }
    },
    setQuantity(state, action: PayloadAction<{ productId: number; quantity: number }>) {
      const item = state.items.find((i) => i.productId === action.payload.productId);
      if (item) item.quantity = clamp(action.payload.quantity, item.stock);
      state.checkoutKey = null;
    },
    removeItem(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.productId !== action.payload);
      state.checkoutKey = null;
    },
    clearCart(state) {
      state.items = [];
      state.checkoutKey = null;
    },
    /** Cria a chave de idempotência, se ainda não existir para este carrinho. */
    ensureCheckoutKey(state) {
      state.checkoutKey ??= newKey();
    },
    /** Restaura o carrinho salvo no localStorage. */
    hydrateCart(state, action: PayloadAction<CartItem[]>) {
      state.items = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Sempre que a lista de produtos chega da API, atualiza preço e estoque
      // dos itens do carrinho e corta quantidades que passaram do estoque.
      .addCase(fetchProducts.fulfilled, (state, action) => {
        const products = action.payload.items;
        for (const product of products) {
          const item = state.items.find((i) => i.productId === product.id);
          if (!item) continue;
          item.name = product.name;
          item.priceCents = product.priceCents;
          item.stock = product.stock;
          if (product.stock > 0) item.quantity = clamp(item.quantity, product.stock);
        }
        // Produto que esgotou sai do carrinho.
        const soldOut = new Set(products.filter((p) => p.stock <= 0).map((p) => p.id));
        state.items = state.items.filter((i) => !soldOut.has(i.productId));
        state.checkoutKey = null; // quantidades podem ter mudado
      });
  },
});

export const { addItem, setQuantity, removeItem, clearCart, hydrateCart, ensureCheckoutKey } = cartSlice.actions;
export default cartSlice.reducer;

/** Total do carrinho em centavos (só para exibir; o total oficial vem do backend). */
export const cartTotalCents = (items: CartItem[]) =>
  items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
