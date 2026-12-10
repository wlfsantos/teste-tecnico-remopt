import request from 'supertest';
import {
  allStocks,
  app,
  authHeader,
  closeDatabase,
  Order,
  OrderItem,
  Product,
  resetDatabase,
  setupTestDatabase,
  stockOf,
  users,
} from './helpers';

// Por padrão, as compras são feitas logado como a cliente Ana.
const asAna = authHeader(users.ana);
const asBruno = authHeader(users.bruno);

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('POST /orders (finalizar compra)', () => {
  it('registra a compra com sucesso e diminui o estoque', async () => {
    const res = await request(app)
      .post('/orders')
      .set(asAna)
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
      .set(asAna)
      .send({ items: [{ productId: 3, quantity: 1 }, { productId: 4, quantity: 1 }] });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(30);
  });

  it('ignora preço e total enviados pelo frontend e usa os do banco', async () => {
    const res = await request(app)
      .post('/orders')
      .set(asAna)
      .send({ totalCents: 1, items: [{ productId: 1, quantity: 1, priceCents: 1 }] });

    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(34990);
    expect(res.body.items[0].unitPriceCents).toBe(34990);
  });

  it('junta itens repetidos do mesmo produto', async () => {
    const res = await request(app)
      .post('/orders')
      .set(asAna)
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
      .set(asAna)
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
    const res = await request(app).post('/orders').set(asAna).send({ items: [{ productId: 5, quantity: 1 }] });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Modem esgotado');
  });

  it('nunca deixa o estoque negativo com compras simultâneas', async () => {
    // Fone tem 2 unidades. Disparamos 6 compras de 1 unidade ao mesmo tempo.
    const responses = await Promise.all(
      Array.from({ length: 6 }, () =>
        request(app).post('/orders').set(asAna).send({ items: [{ productId: 2, quantity: 1 }] }),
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
      const res = await request(app).post('/orders').set(asAna).send(body as object);

      expect(res.status).toBe(400);
      expect(typeof res.body.error).toBe('string');
      expect(await allStocks()).toEqual(before);
      expect(await Order.count()).toBe(0);
    });

    it('responde 400 para JSON malformado', async () => {
      const res = await request(app)
        .post('/orders')
        .set(asAna)
        .set('Content-Type', 'application/json')
        .send('{"items": [');

      expect(res.status).toBe(400);
    });

    it('responde 404 para produto que não existe, sem alterar nada', async () => {
      const before = await allStocks();
      const res = await request(app)
        .post('/orders')
        .set(asAna)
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
    await request(app).post('/orders').set(asAna).send({ items: [{ productId: 1, quantity: 1 }] });
    await request(app).post('/orders').set(asAna).send({ items: [{ productId: 3, quantity: 2 }] });

    const res = await request(app).get('/orders').set(asAna);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].totalCents).toBe(20);
    expect(res.body[0].items[0]).toMatchObject({ productName: 'Adesivo 10 centavos', quantity: 2 });
    expect(new Date(res.body[0].createdAt).toString()).not.toBe('Invalid Date');
  });

  it('mantém o preço da época mesmo se o produto mudar de preço depois', async () => {
    await request(app).post('/orders').set(asAna).send({ items: [{ productId: 1, quantity: 1 }] });
    await Product.update({ priceCents: 99999 }, { where: { id: 1 } });

    const res = await request(app).get('/orders').set(asAna);
    expect(res.body[0].items[0].unitPriceCents).toBe(34990);
  });

  it('mantém o nome da época mesmo se o produto for renomeado depois', async () => {
    await request(app).post('/orders').set(asAna).send({ items: [{ productId: 1, quantity: 1 }] });
    await Product.update({ name: 'Roteador novo' }, { where: { id: 1 } });

    const res = await request(app).get('/orders').set(asAna);
    expect(res.body[0].items[0].productName).toBe('Roteador Wi-Fi');
  });
});

describe('login e dono da compra', () => {
  it('recusa compra sem login (401) e não altera nada', async () => {
    const before = await allStocks();
    const res = await request(app).post('/orders').send({ items: [{ productId: 1, quantity: 1 }] });

    expect(res.status).toBe(401);
    expect(await allStocks()).toEqual(before);
    expect(await Order.count()).toBe(0);
  });

  it('recusa token inválido (401)', async () => {
    const res = await request(app)
      .get('/orders')
      .set({ Authorization: 'Bearer token-falso' });

    expect(res.status).toBe(401);
  });

  it('cada pessoa vê só as próprias compras', async () => {
    const anaOrder = await request(app).post('/orders').set(asAna).send({ items: [{ productId: 1, quantity: 1 }] });
    await request(app).post('/orders').set(asBruno).send({ items: [{ productId: 3, quantity: 1 }] });

    const anaHistory = await request(app).get('/orders').set(asAna);
    const brunoHistory = await request(app).get('/orders').set(asBruno);

    expect(anaHistory.body).toHaveLength(1);
    expect(anaHistory.body[0].id).toBe(anaOrder.body.id);
    expect(brunoHistory.body).toHaveLength(1);
    expect(brunoHistory.body[0].items[0].productName).toBe('Adesivo 10 centavos');

    // Bruno não consegue abrir a compra da Ana pelo id.
    const other = await request(app).get(`/orders/${anaOrder.body.id}`).set(asBruno);
    expect(other.status).toBe(404);
    const own = await request(app).get(`/orders/${anaOrder.body.id}`).set(asAna);
    expect(own.status).toBe(200);
  });
});

describe('chave de idempotência (Idempotency-Key)', () => {
  const body = { items: [{ productId: 1, quantity: 1 }] };

  it('repetir o pedido com a mesma chave não cria outra compra', async () => {
    const first = await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'chave-1').send(body);
    const second = await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'chave-1').send(body);

    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.headers['idempotent-replayed']).toBe('true');
    expect(second.body.id).toBe(first.body.id);
    expect(await Order.count()).toBe(1);
    expect(await stockOf(1)).toBe(4); // baixou só uma vez
  });

  it('mesma chave enviada várias vezes ao mesmo tempo gera uma única compra', async () => {
    const responses = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(app).post('/orders').set(asAna).set('Idempotency-Key', 'duplo-clique').send(body),
      ),
    );

    expect(responses.map((r) => r.status).sort()).toEqual([200, 200, 200, 201]);
    expect(new Set(responses.map((r) => r.body.id)).size).toBe(1);
    expect(await Order.count()).toBe(1);
    expect(await stockOf(1)).toBe(4);
  });

  it('chaves diferentes geram compras diferentes', async () => {
    await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'a').send(body);
    await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'b').send(body);

    expect(await Order.count()).toBe(2);
  });

  it('a mesma chave de outra pessoa não devolve a compra alheia', async () => {
    const ana = await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'igual').send(body);
    const bruno = await request(app).post('/orders').set(asBruno).set('Idempotency-Key', 'igual').send(body);

    expect(bruno.status).toBe(201);
    expect(bruno.body.id).not.toBe(ana.body.id);
  });

  it('compra recusada por estoque não "gasta" a chave', async () => {
    const tooMany = { items: [{ productId: 2, quantity: 99 }] };
    const refused = await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'k').send(tooMany);
    const retry = await request(app)
      .post('/orders')
      .set(asAna)
      .set('Idempotency-Key', 'k')
      .send({ items: [{ productId: 2, quantity: 1 }] });

    expect(refused.status).toBe(409);
    expect(retry.status).toBe(201);
  });

  it('recusa chave longa demais (400)', async () => {
    const res = await request(app).post('/orders').set(asAna).set('Idempotency-Key', 'x'.repeat(101)).send(body);
    expect(res.status).toBe(400);
  });
});
