import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CartPanel } from '@/components/CartPanel';
import type { RootState } from '@/store';
import { renderWithStore } from './renderWithStore';

const cart = {
  items: [
    { productId: 7, name: 'Fone Bluetooth', priceCents: 18990, stock: 3, quantity: 2 },
    { productId: 2, name: 'Chip 5G', priceCents: 1000, stock: 50, quantity: 1 },
  ],
  checkoutKey: null,
};

const loggedIn = {
  user: { id: 1, name: 'Ana', email: 'ana@teste.dev', role: 'customer' as const },
  token: 'token-de-teste',
  hydrated: true,
  status: 'idle' as const,
  error: null,
};

const text = (value: string) => (content: string) => content.replace(/\s/g, ' ').includes(value);

describe('<CartPanel />', () => {
  it('mostra subtotal de cada item e o total', () => {
    renderWithStore(<CartPanel />, { cart } as Partial<RootState>);

    expect(screen.getByText(text('R$ 379,80'))).toBeInTheDocument(); // 2 x 189,90
    expect(screen.getByText(text('R$ 389,80'))).toBeInTheDocument(); // total
  });

  it('não deixa aumentar além do estoque', async () => {
    const { store } = renderWithStore(<CartPanel />, { cart } as Partial<RootState>);
    const plus = screen.getByRole('button', { name: 'Aumentar quantidade de Fone Bluetooth' });

    await userEvent.click(plus); // 2 -> 3
    expect(store.getState().cart.items[0].quantity).toBe(3);
    expect(plus).toBeDisabled(); // estoque é 3
  });

  it('remove item do carrinho', async () => {
    const { store } = renderWithStore(<CartPanel />, { cart } as Partial<RootState>);
    await userEvent.click(screen.getByRole('button', { name: 'Remover Chip 5G' }));
    expect(store.getState().cart.items.map((i) => i.name)).toEqual(['Fone Bluetooth']);
  });

  it('pede login antes de finalizar', () => {
    renderWithStore(<CartPanel />, { cart } as Partial<RootState>);
    expect(screen.getByRole('link', { name: 'Entrar para finalizar' })).toBeInTheDocument();
  });

  it('mostra a mensagem da API quando falta estoque e mantém o carrinho', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
      String(url).includes('/orders')
        ? new Response(
            JSON.stringify({ error: 'Estoque insuficiente para "Fone Bluetooth" (disponível: 1, pedido: 2).' }),
            { status: 409 },
          )
        : new Response(JSON.stringify({ items: [], page: 1, pageSize: 6, total: 0, totalPages: 1 })),
    );
    const { store } = renderWithStore(<CartPanel />, { cart, auth: loggedIn } as Partial<RootState>);

    await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

    expect(await screen.findByText(/Estoque insuficiente para "Fone Bluetooth"/)).toBeInTheDocument();
    expect(store.getState().cart.items).toHaveLength(2);

    // O pedido foi com token, chave de idempotência e só ids/quantidades (sem preço).
    const [, init] = fetchMock.mock.calls.find(([url]) => String(url).includes('/orders'))!;
    const headers = init!.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer token-de-teste');
    expect(headers['Idempotency-Key']).toBeTruthy();
    expect(JSON.parse(init!.body as string)).toEqual({
      items: [
        { productId: 7, quantity: 2 },
        { productId: 2, quantity: 1 },
      ],
    });
  });

  it('esvazia o carrinho depois de uma compra com sucesso', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
      String(url).includes('/orders')
        ? new Response(
            JSON.stringify({ id: 1, createdAt: new Date().toISOString(), totalCents: 38980, items: [] }),
            { status: 201 },
          )
        : new Response(JSON.stringify({ items: [], page: 1, pageSize: 6, total: 0, totalPages: 1 })),
    );
    const { store } = renderWithStore(<CartPanel />, { cart, auth: loggedIn } as Partial<RootState>);

    await userEvent.click(screen.getByRole('button', { name: 'Finalizar compra' }));

    await waitFor(() => expect(store.getState().cart.items).toEqual([]));
    expect(store.getState().orders.lastOrder?.id).toBe(1);
  });
});
