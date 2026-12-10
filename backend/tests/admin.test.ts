import request from 'supertest';
import { app, authHeader, closeDatabase, resetDatabase, setupTestDatabase, users } from './helpers';

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

async function comprar(user: { id: number; role: 'customer' | 'admin' }, items: { productId: number; quantity: number }[]) {
  const res = await request(app).post('/orders').set(authHeader(user)).send({ items });
  expect(res.status).toBe(201);
  return res.body;
}

describe('GET /admin/orders (histórico de todos os clientes)', () => {
  it('admin vê as compras de todos, mais recentes primeiro, com quem comprou', async () => {
    const daAna = await comprar(users.ana, [{ productId: 1, quantity: 1 }]);
    const doBruno = await comprar(users.bruno, [
      { productId: 3, quantity: 2 },
      { productId: 4, quantity: 1 },
    ]);

    const res = await request(app).get('/admin/orders').set(authHeader(users.admin));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 10, total: 2, totalPages: 1 });
    expect(res.body.items.map((o: { id: number }) => o.id)).toEqual([doBruno.id, daAna.id]);
    expect(res.body.items[0]).toMatchObject({
      totalCents: 40,
      customer: { id: users.bruno.id, name: 'Bruno', email: 'bruno@teste.dev' },
    });
    expect(res.body.items[0].items).toHaveLength(2);
    expect(res.body.items[1]).toMatchObject({
      totalCents: 34990,
      customer: { id: users.ana.id, name: 'Ana', email: 'ana@teste.dev' },
    });
    // Nunca devolve dados sensíveis do cliente.
    expect(res.body.items[0].customer).not.toHaveProperty('passwordHash');
  });

  it('filtra por nome ou e-mail do cliente', async () => {
    await comprar(users.ana, [{ productId: 1, quantity: 1 }]);
    await comprar(users.bruno, [{ productId: 3, quantity: 1 }]);

    const porNome = await request(app).get('/admin/orders').query({ search: 'ANA' }).set(authHeader(users.admin));
    expect(porNome.body.total).toBe(1);
    expect(porNome.body.items[0].customer.name).toBe('Ana');

    const porEmail = await request(app)
      .get('/admin/orders')
      .query({ search: 'bruno@' })
      .set(authHeader(users.admin));
    expect(porEmail.body.total).toBe(1);
    expect(porEmail.body.items[0].customer.name).toBe('Bruno');
  });

  it('pagina contando compras, não itens', async () => {
    await comprar(users.ana, [
      { productId: 3, quantity: 1 },
      { productId: 4, quantity: 1 },
    ]);
    await comprar(users.ana, [{ productId: 3, quantity: 1 }]);
    await comprar(users.bruno, [{ productId: 4, quantity: 1 }]);

    const res = await request(app)
      .get('/admin/orders')
      .query({ page: 2, pageSize: 2 })
      .set(authHeader(users.admin));

    expect(res.body).toMatchObject({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].items).toHaveLength(2); // a compra mais antiga, com 2 itens
  });

  it('responde 401 sem login e 403 para cliente', async () => {
    expect((await request(app).get('/admin/orders')).status).toBe(401);
    expect((await request(app).get('/admin/orders').set(authHeader(users.ana))).status).toBe(403);
  });

  it('responde 400 para paginação inválida', async () => {
    const res = await request(app).get('/admin/orders').query({ page: 0 }).set(authHeader(users.admin));
    expect(res.status).toBe(400);
  });

  it('o histórico do cliente continua mostrando só as compras dele', async () => {
    await comprar(users.ana, [{ productId: 1, quantity: 1 }]);
    await comprar(users.bruno, [{ productId: 3, quantity: 1 }]);

    const res = await request(app).get('/orders').set(authHeader(users.ana));
    expect(res.body).toHaveLength(1);
  });
});
