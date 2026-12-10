import request from 'supertest';
import { app, authHeader, closeDatabase, PASSWORD, resetDatabase, setupTestDatabase, User, users } from './helpers';

beforeAll(setupTestDatabase);
beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('POST /auth/register', () => {
  it('cria a conta como cliente e devolve token', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Carla', email: ' Carla@Teste.dev ', password: 'segredo1' });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({ name: 'Carla', email: 'carla@teste.dev', role: 'customer' });

    // A senha não é guardada em texto puro.
    const saved = await User.findOne({ where: { email: 'carla@teste.dev' } });
    expect(saved!.passwordHash).not.toContain('segredo1');
  });

  it('não deixa virar admin pelo cadastro', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Esperto', email: 'esperto@teste.dev', password: 'segredo1', role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
  });

  it('recusa e-mail já cadastrado (409)', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ name: 'Outra Ana', email: users.ana.email, password: 'segredo1' });

    expect(res.status).toBe(409);
  });

  it.each([
    ['sem nome', { email: 'x@teste.dev', password: 'segredo1' }],
    ['e-mail inválido', { name: 'X', email: 'nao-e-email', password: 'segredo1' }],
    ['senha curta', { name: 'Xavier', email: 'x@teste.dev', password: '123' }],
  ])('recusa cadastro %s (400)', async (_case, body) => {
    const res = await request(app).post('/auth/register').send(body);
    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  it('entra com e-mail e senha corretos', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'ANA@teste.dev', password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: users.ana.id, role: 'customer' });

    const me = await request(app).get('/auth/me').set({ Authorization: `Bearer ${res.body.token}` });
    expect(me.body.email).toBe(users.ana.email);
  });

  it('recusa senha errada e e-mail inexistente com a mesma mensagem (401)', async () => {
    const wrongPassword = await request(app).post('/auth/login').send({ email: users.ana.email, password: 'errada' });
    const unknownEmail = await request(app).post('/auth/login').send({ email: 'ninguem@teste.dev', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toBe(unknownEmail.body.error);
  });
});

describe('GET /auth/me', () => {
  it('exige login (401)', async () => {
    expect((await request(app).get('/auth/me')).status).toBe(401);
  });

  it('devolve o usuário do token', async () => {
    const res = await request(app).get('/auth/me').set(authHeader(users.admin));
    expect(res.body).toEqual({ id: users.admin.id, name: 'Admin', email: users.admin.email, role: 'admin' });
  });
});
