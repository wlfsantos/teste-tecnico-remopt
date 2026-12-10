import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminOrders } from '@/components/AdminOrders';

const page = {
  items: [
    {
      id: 7,
      createdAt: '2026-12-10T15:00:00.000Z',
      totalCents: 37980,
      customer: { id: 2, name: 'Cliente Exemplo', email: 'cliente@conecta.dev' },
      items: [
        { productId: 7, productName: 'Fone de ouvido Bluetooth', quantity: 2, unitPriceCents: 18990, subtotalCents: 37980 },
      ],
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
  totalPages: 1,
};

describe('<AdminOrders />', () => {
  it('mostra as compras de todos os clientes com quem comprou e o total', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response(JSON.stringify(page)));

    render(<AdminOrders token="tok" onUnauthorized={() => {}} />);

    expect(await screen.findByText('Pedido nº 7 · Cliente Exemplo')).toBeInTheDocument();
    expect(screen.getByText(/cliente@conecta\.dev/)).toBeInTheDocument();
    expect(screen.getAllByText('R$ 379,80').length).toBeGreaterThan(0);

    // Chamou a rota de admin com o token.
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/admin/orders?page=1&pageSize=10');
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('busca pelo nome ou e-mail do cliente', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response(JSON.stringify({ ...page, items: [], total: 0 })));

    render(<AdminOrders token="tok" onUnauthorized={() => {}} />);
    await userEvent.type(screen.getByLabelText('Buscar por nome ou e-mail do cliente'), 'ana');

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes('search=ana'))).toBe(true),
    );
    expect(await screen.findByText('Nenhuma compra encontrada para essa busca.')).toBeInTheDocument();
  });

  it('avisa quando a sessão expira (401)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () => new Response(JSON.stringify({ error: 'Faça login.' }), { status: 401 }),
    );
    const onUnauthorized = vi.fn();

    render(<AdminOrders token="tok" onUnauthorized={onUnauthorized} />);

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });
});
