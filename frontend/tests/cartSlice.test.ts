import { describe, expect, it } from 'vitest';
import type { Product } from '@/lib/api';
import cartReducer, { addItem, cartTotalCents, ensureCheckoutKey, removeItem, setQuantity } from '@/store/cartSlice';
import { fetchProducts } from '@/store/productsSlice';

const fone: Product = { id: 7, name: 'Fone', priceCents: 18990, stock: 3 };
const modem: Product = { id: 9, name: 'Modem', priceCents: 27990, stock: 0 };

const empty = cartReducer(undefined, { type: 'init' });

describe('cartSlice', () => {
  it('adiciona produto e não deixa passar do estoque', () => {
    let state = cartReducer(empty, addItem({ product: fone, quantity: 2 }));
    state = cartReducer(state, addItem({ product: fone, quantity: 5 }));

    expect(state.items).toHaveLength(1);
    expect(state.items[0].quantity).toBe(3); // estoque é 3
  });

  it('não adiciona produto esgotado', () => {
    const state = cartReducer(empty, addItem({ product: modem, quantity: 1 }));
    expect(state.items).toHaveLength(0);
  });

  it('alterar quantidade fica entre 1 e o estoque', () => {
    let state = cartReducer(empty, addItem({ product: fone, quantity: 1 }));
    state = cartReducer(state, setQuantity({ productId: 7, quantity: 99 }));
    expect(state.items[0].quantity).toBe(3);
    state = cartReducer(state, setQuantity({ productId: 7, quantity: 0 }));
    expect(state.items[0].quantity).toBe(1);
  });

  it('remove item', () => {
    let state = cartReducer(empty, addItem({ product: fone, quantity: 1 }));
    state = cartReducer(state, removeItem(7));
    expect(state.items).toEqual([]);
  });

  it('calcula o total em centavos sem erro de arredondamento', () => {
    let state = cartReducer(empty, addItem({ product: { id: 1, name: 'A', priceCents: 10, stock: 5 }, quantity: 1 }));
    state = cartReducer(state, addItem({ product: { id: 2, name: 'B', priceCents: 20, stock: 5 }, quantity: 1 }));
    expect(cartTotalCents(state.items)).toBe(30);
  });

  it('ao receber produtos da API, ajusta estoque e tira os que esgotaram', () => {
    let state = cartReducer(empty, addItem({ product: fone, quantity: 3 }));
    state = cartReducer(state, addItem({ product: { ...modem, stock: 2 }, quantity: 1 }));

    const page = {
      items: [
        { ...fone, stock: 1, priceCents: 17990 },
        { ...modem, stock: 0 },
      ],
      page: 1,
      pageSize: 6,
      total: 2,
      totalPages: 1,
    };
    state = cartReducer(state, fetchProducts.fulfilled(page, 'req', undefined));

    expect(state.items).toEqual([
      { productId: 7, name: 'Fone', priceCents: 17990, stock: 1, quantity: 1 },
    ]);
  });

  it('a chave de idempotência se mantém até o carrinho mudar', () => {
    let state = cartReducer(empty, addItem({ product: fone, quantity: 1 }));
    state = cartReducer(state, ensureCheckoutKey());
    const key = state.checkoutKey;
    expect(key).toBeTruthy();

    state = cartReducer(state, ensureCheckoutKey());
    expect(state.checkoutKey).toBe(key); // nova tentativa, mesma chave

    state = cartReducer(state, setQuantity({ productId: 7, quantity: 2 }));
    expect(state.checkoutKey).toBeNull(); // carrinho mudou, próxima compra terá outra chave
  });
});
