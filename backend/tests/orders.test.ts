import request from 'supertest';
import { createApp } from '../src/app';
import { sequelize } from '../src/database/connection';
import { migrator } from '../src/database/migrator';
import { Order, OrderItem, Product } from '../src/models';

const app = createApp();

// Produtos fixos para cada teste (ids 1, 2, 3, 4 porque reiniciamos a sequência).
const fixtures = [
  { name: 'Roteador Wi-Fi', priceCents: 34990, stock: 5 }, // id 1
  { name: 'Fone Bluetooth', priceCents: 18990, stock: 2 }, // id 2
  { name: 'Adesivo 10 centavos', priceCents: 10, stock: 10 }, // id 3
  { name: 'Adesivo 20 centavos', priceCents: 20, stock: 10 }, // id 4
  { name: 'Modem esgotado', priceCents: 27990, stock: 0 }, // id 5
];

async function stockOf(id: number) {
  const product = await Product.findByPk(id);
  return product!.stock;
}

async function allStocks() {
  const products = await Product.findAll({ order: [['id', 'ASC']] });
  return products.map((p) => p.stock);
}

beforeAll(async () => {
  await migrator.up();
});

beforeEach(async () => {
  await sequelize.query('TRUNCATE order_items, orders, products RESTART IDENTITY CASCADE');
  await Product.bulkCreate(fixtures);
});

afterAll(async () => {
  await sequelize.close();
});

describe('POST /orders (finalizar compra)', () => {
  it('registra a compra com sucesso e diminui o estoque', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: 1, quantity: 2 }, { productId: 2, quantity: 1 }] });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(2 * 34990 + 18990);
    expect(res.body.items).toEqual([
      expect.objectContaining({ productId: 1, quantity: 2, unitPriceCents: 34990, subtotalCents: 69980 }),
      expect.objectContaining({ productId: 2, quantity: 1, unitPriceCents: 18990, subtotalCents: 18990 }),
    ]);

    expect(await stockOf(1)).toBe(3);
    expect(await stockOf(2)).toBe(1);
    expect(await Order.count()).toBe(1);
    expect(await OrderItem.count()).toBe(2);
  });

  it('soma valores sem erro de arredondamento (0,10 + 0,20 = 0,30)', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: 3, quantity: 1 }, { productId: 4, quantity: 1 }] });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(30);
  });

  it('ignora preço e total enviados pelo frontend e usa os do banco', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ totalCents: 1, items: [{ productId: 1, quantity: 1, priceCents: 1 }] });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(34990);
    expect(res.body.items[0].unitPriceCents).toBe(34990);
  });

  it('junta itens repetidos do mesmo produto', async () => {
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: 1, quantity: 1 }, { productId: 1, quantity: 2 }] });

    expect(res.status).toBe(201);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].quantity).toBe(3);
    expect(await stockOf(1)).toBe(2);
  });

  it('recusa a compra inteira se faltar estoque e não altera nada no banco', async () => {
    const before = await allStocks();

    // Produto 1 tem estoque; produto 2 só tem 2 unidades e pedimos 3.
    const res = await request(app)
      .post('/orders')
      .send({ items: [{ productId: 1, quantity: 1 }, { productId: 2, quantity: 3 }] });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Fone Bluetooth');
    expect(res.body.details.products).toEqual([
      { productId: 2, productName: 'Fone Bluetooth', available: 2, requested: 3 },
    ]);

    // Nada mudou: nem o estoque do produto 1 (que tinha estoque), nem compras gravadas.
    expect(await allStocks()).toEqual(before);
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  it('recusa produto esgotado', async () => {
    const res = await request(app).post('/orders').send({ items: [{ productId: 5, quantity: 1 }] });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Modem esgotado');
  });

  it('nunca deixa o estoque negativo com compras simultâneas', async () => {
    // Fone tem 2 unidades. Disparamos 6 compras de 1 unidade ao mesmo tempo.
    const responses = await Promise.all(
      Array.from({ length: 6 }, () =>
        request(app).post('/orders').send({ items: [{ productId: 2, quantity: 1 }] }),
      ),
    );

    const statuses = responses.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(2);
    expect(statuses.filter((s) => s === 409)).toHaveLength(4);
    expect(await stockOf(2)).toBe(0);
    expect(await Order.count()).toBe(2);
  });

  describe('dados inválidos', () => {
    const invalidBodies: [string, unknown][] = [
      ['carrinho vazio', { items: [] }],
      ['sem lista de itens', {}],
      ['quantidade zero', { items: [{ productId: 1, quantity: 0 }] }],
      ['quantidade negativa', { items: [{ productId: 1, quantity: -2 }] }],
      ['quantidade decimal', { items: [{ productId: 1, quantity: 1.5 }] }],
      ['quantidade como texto', { items: [{ productId: 1, quantity: 'dois' }] }],
      ['productId ausente', { items: [{ quantity: 1 }] }],
    ];

    it.each(invalidBodies)('responde 400 para %s, sem alterar nada', async (_case, body) => {
      const before = await allStocks();
      const res = await request(app).post('/orders').send(body as object);

      expect(res.status).toBe(400);
      expect(typeof res.body.error).toBe('string');
      expect(await allStocks()).toEqual(before);
      expect(await Order.count()).toBe(0);
    });

    it('responde 400 para JSON malformado', async () => {
      const res = await request(app)
        .post('/orders')
        .set('Content-Type', 'application/json')
        .send('{"items": [');

      expect(res.status).toBe(400);
    });

    it('responde 404 para produto que não existe, sem alterar nada', async () => {
      const before = await allStocks();
      const res = await request(app)
        .post('/orders')
        .send({ items: [{ productId: 1, quantity: 1 }, { productId: 999, quantity: 1 }] });

      expect(res.status).toBe(404);
      expect(res.body.error).toContain('999');
      expect(await allStocks()).toEqual(before);
      expect(await Order.count()).toBe(0);
    });
  });
});

describe('GET /orders (histórico)', () => {
  it('lista as compras com data, total e itens, mais recentes primeiro', async () => {
    await request(app).post('/orders').send({ items: [{ productId: 1, quantity: 1 }] });
    await request(app).post('/orders').send({ items: [{ productId: 3, quantity: 2 }] });

    const res = await request(app).get('/orders');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].totalCents).toBe(20);
    expect(res.body[0].items[0]).toMatchObject({ productName: 'Adesivo 10 centavos', quantity: 2 });
    expect(new Date(res.body[0].createdAt).toString()).not.toBe('Invalid Date');
  });

  it('mantém o preço da época mesmo se o produto mudar de preço depois', async () => {
    await request(app).post('/orders').send({ items: [{ productId: 1, quantity: 1 }] });
    await Product.update({ priceCents: 99999 }, { where: { id: 1 } });

    const res = await request(app).get('/orders');
    expect(res.body[0].items[0].unitPriceCents).toBe(34990);
  });

  it('mantém o nome da época mesmo se o produto for renomeado depois', async () => {
    await request(app).post('/orders').send({ items: [{ productId: 1, quantity: 1 }] });
    await Product.update({ name: 'Roteador novo' }, { where: { id: 1 } });

    const res = await request(app).get('/orders');
    expect(res.body[0].items[0].productName).toBe('Roteador Wi-Fi');
  });
});

describe('GET /products', () => {
  it('lista os produtos com nome, preço e estoque, paginados', async () => {
    const res = await request(app).get('/products');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 12, total: fixtures.length, totalPages: 1 });
    expect(res.body.items).toHaveLength(fixtures.length);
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
