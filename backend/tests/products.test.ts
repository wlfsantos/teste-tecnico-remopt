import request from 'supertest';
import { app, closeDatabase, productFixtures, resetDatabase, setupTestDatabase } from './helpers';

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('GET /products', () => {
  it('lista os produtos com nome, preço e estoque, paginados', async () => {
    const res = await request(app).get('/products');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 12, total: productFixtures.length, totalPages: 1 });
    expect(res.body.items).toHaveLength(productFixtures.length);
    expect(res.body.items).toContainEqual({ id: 5, name: 'Modem esgotado', priceCents: 27990, stock: 0 });
  });

  it('devolve a página pedida', async () => {
    // Ordem alfabética: Adesivo 10, Adesivo 20, Fone, Modem, Roteador
    const res = await request(app).get('/products').query({ page: 2, pageSize: 2 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 2, pageSize: 2, total: 5, totalPages: 3 });
    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual(['Fone Bluetooth', 'Modem esgotado']);
  });

  it('responde 400 para paginação inválida', async () => {
    expect((await request(app).get('/products').query({ page: 0 })).status).toBe(400);
    expect((await request(app).get('/products').query({ pageSize: 500 })).status).toBe(400);
    expect((await request(app).get('/products').query({ page: 'abc' })).status).toBe(400);
  });

  it('filtra por nome sem diferenciar maiúsculas', async () => {
    const res = await request(app).get('/products').query({ search: 'adesivo' });

    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual([
      'Adesivo 10 centavos',
      'Adesivo 20 centavos',
    ]);
  });
});
