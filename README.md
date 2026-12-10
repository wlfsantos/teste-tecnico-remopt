# Conecta Mercado: mini mercado online

Teste técnico de estágio em desenvolvimento web. Uma lojinha de tecnologia e conectividade do dia a dia
(roteador Wi-Fi, chip 5G, cabos, carregador, fone, power bank...). A pessoa vê os produtos, monta o
carrinho, entra na conta e finaliza a compra; a compra é gravada no banco e o estoque diminui.

**Versão online:** https://teste-tecnico-remopt.vercel.app (tela na Vercel, API no Render, banco no Neon).
A API gratuita do Render "dorme" sem uso, então o primeiro acesso pode levar cerca de 1 minuto.
Para avaliar, o jeito principal continua sendo o `docker compose up --build` descrito abaixo.

| Camada | Tecnologia |
| --- | --- |
| Backend | Node.js 24, TypeScript, Express 5, Zod, JWT |
| Banco | PostgreSQL 17, Sequelize 6 (migrações com Umzug) |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, MUI 9, Redux Toolkit |
| Ambiente | Docker e Docker Compose |
| Testes | Backend: Jest + Supertest contra PostgreSQL real. Frontend: Vitest + Testing Library |
| CI | GitHub Actions (testes e builds a cada push) |

## Como rodar

Só é preciso ter o Docker instalado. Na raiz do repositório:

```bash
docker compose up --build
```

| O quê | Endereço |
| --- | --- |
| Tela (frontend) | http://localhost:3000 |
| API (backend) | http://localhost:4000 (ex.: http://localhost:4000/products) |

Na subida, a API espera o banco ficar pronto, **roda as migrações** (cria as tabelas) e **roda o seed**:
12 produtos com estoques variados (2 esgotados) e dois usuários de exemplo. Migrações e seed ficam
registrados no banco (`SequelizeMeta` e `SequelizeData`), então não rodam de novo nas próximas subidas.

| Usuário de exemplo | E-mail | Senha | Pode |
| --- | --- | --- | --- |
| Administrador | `admin@conecta.dev` | `Conecta-Admin-2026` | comprar, cadastrar/editar produtos e ver as compras de todos os clientes em `/admin` |
| Cliente | `cliente@conecta.dev` | `Conecta-Cliente-2026` | comprar e ver o próprio histórico |

As senhas vêm de `ADMIN_PASSWORD` e `CUSTOMER_PASSWORD` (esses valores são o padrão local). As primeiras
senhas de exemplo (`admin123`, `cliente123`) estavam em listas de senhas vazadas e o navegador avisava;
o seed `20261210-03-update-sample-passwords` troca essas senhas em bancos que já existiam.

Também dá para criar uma conta nova na tela "Entrar". Para começar do zero (apagar o banco):
`docker compose down -v`.

## Como rodar os testes

**Backend** (59 testes), com o banco rodando (por exemplo, depois do `docker compose up`), em outro terminal:

```bash
docker compose run --rm backend npm test
```

Os testes usam um banco separado, `mercado_test`, criado automaticamente, então não mexem nos dados da
aplicação. Arquivos em `backend/tests/`:

- `orders.test.ts`: compra com sucesso diminui o estoque e grava compra + itens com nome e preço da
  época; `0,10 + 0,20 = 0,30`; preço/total enviados pelo frontend são ignorados; compra recusada por
  falta de estoque (409) **não altera nada** no banco; produto esgotado; 6 compras simultâneas de um
  produto com 2 unidades (exatamente 2 passam, estoque termina em 0); dados inválidos (400) e produto
  inexistente (404) sem gravar nada; compra sem login (401); cada pessoa vê só as próprias compras;
  chave de idempotência (repetição, repetições simultâneas, chaves de pessoas diferentes).
- `auth.test.ts`: cadastro, e-mail repetido (409), dados inválidos (400), login, senha errada (401),
  ninguém vira admin pelo cadastro, senha guardada só como hash.
- `products.test.ts`: listagem, paginação, busca, cadastro e edição só por admin (401/403), validação.
- `admin.test.ts`: compras de todos os clientes com quem comprou, busca por nome/e-mail, paginação que
  conta compras (não itens), 401 sem login e 403 para cliente.
- `seeders.test.ts`: o seed troca as senhas de exemplo antigas e não mexe numa senha que já foi mudada.

**Frontend** (32 testes), sem instalar nada além do Docker:

```bash
docker build --target build -t mercado-web-build ./frontend
docker run --rm mercado-web-build npm test
```

Ou, com Node instalado: `cd frontend && npm ci && npm test`. Arquivos em `frontend/tests/`: conversão de
dinheiro, regras do carrinho (`cartSlice`), `CartPanel` (subtotal/total, limite de estoque, login antes
de comprar, mensagem de falta de estoque, carrinho esvaziado após a compra) e `ProductCard`.

Logs completos de uma execução de todos os testes, a partir de um clone limpo: [`docs/test-logs/`](docs/test-logs/).

A cada push, o GitHub Actions (`.github/workflows/ci.yml`) roda os testes do backend (com um PostgreSQL
de serviço), os testes e o build do frontend, e o `docker compose build`.

## Rotas da API

Todas as respostas são JSON. Valores em dinheiro são **inteiros em centavos** (`18990` = R$ 189,90).
Erros sempre vêm no formato `{ "error": "mensagem", "details": ... }`.

Rotas marcadas com 🔒 exigem o cabeçalho `Authorization: Bearer <token>` (o token vem do login).
Sem token ou com token inválido: `401`. Rotas 👑 exigem um usuário administrador: senão `403`.

### `GET /health`
Verifica se a API está no ar. Resposta `200`: `{ "status": "ok" }`.

### Conta

| Método e caminho | Recebe | Devolve |
| --- | --- | --- |
| `POST /auth/register` | `{ "name", "email", "password" }` (senha com 6+ caracteres) | `201` `{ token, user }`. `400` dados inválidos, `409` e-mail já cadastrado |
| `POST /auth/login` | `{ "email", "password" }` | `200` `{ token, user }`. `401` e-mail ou senha incorretos |
| 🔒 `GET /auth/me` | | `200` `{ id, name, email, role }` |

`user` = `{ "id": 2, "name": "Cliente Exemplo", "email": "cliente@conecta.dev", "role": "customer" }`.
O cadastro sempre cria `customer`; `admin` só existe pelo seed.

### Produtos

#### `GET /products?search=texto&page=1&pageSize=12`
Lista os produtos em ordem alfabética. Todos os parâmetros são opcionais: `search` busca por parte do
nome (sem diferenciar maiúsculas), `page` começa em 1, `pageSize` vai de 1 a 100 (padrão 12).
`400` se a paginação for inválida.

```json
{
  "items": [{ "id": 7, "name": "Fone de ouvido Bluetooth", "priceCents": 18990, "stock": 3 }],
  "page": 1,
  "pageSize": 12,
  "total": 12,
  "totalPages": 1
}
```

#### 🔒👑 `POST /products` e 🔒👑 `PUT /products/:id`
Cadastram (`201`) ou editam (`200`) um produto. Corpo: `{ "name": "Antena 4G", "priceCents": 15990, "stock": 7 }`.
Devolvem o produto. `400` dados inválidos (nome curto, preço/estoque negativo ou não inteiro), `404`
produto inexistente no `PUT`.

### Compras

#### 🔒 `POST /orders`
Finaliza a compra do usuário logado. Recebe só os ids e as quantidades; **preço e total são calculados
no backend**.

Cabeçalho opcional `Idempotency-Key: <texto único>` (o frontend manda um UUID): se o mesmo pedido for
enviado de novo com a mesma chave (duplo clique, nova tentativa de rede), a API **não cria outra
compra** e devolve a que já existe, com status `200` e o cabeçalho `Idempotent-Replayed: true`.

Corpo:
```json
{ "items": [{ "productId": 1, "quantity": 2 }, { "productId": 7, "quantity": 1 }] }
```

Resposta `201`:
```json
{
  "id": 1,
  "createdAt": "2026-12-10T18:30:00.000Z",
  "totalCents": 88970,
  "items": [
    { "productId": 1, "productName": "Roteador Wi-Fi 6 Dual Band", "quantity": 2, "unitPriceCents": 34990, "subtotalCents": 69980 },
    { "productId": 7, "productName": "Fone de ouvido Bluetooth", "quantity": 1, "unitPriceCents": 18990, "subtotalCents": 18990 }
  ]
}
```

Erros:

| Status | Quando | Exemplo de `error` |
| --- | --- | --- |
| 400 | carrinho vazio, quantidade ≤ 0 ou não inteira, campos faltando, JSON inválido, `Idempotency-Key` com mais de 100 caracteres | `"O carrinho está vazio."` |
| 401 | sem login ou token inválido | `"Faça login para continuar."` |
| 404 | algum produto não existe | `"Produto não encontrado (id: 999)."` |
| 409 | falta estoque em algum item (nada é gravado) | `"Estoque insuficiente para \"Fone de ouvido Bluetooth\" (disponível: 3, pedido: 5)."` |

No 409, `details.products` traz a lista `{ productId, productName, available, requested }` de cada
produto sem estoque suficiente.

#### 🔒 `GET /orders`
Histórico do usuário logado, mais recentes primeiro. `200` com uma lista no mesmo formato acima.

#### 🔒 `GET /orders/:id`
Uma compra do usuário logado. `200` com a compra, `400` id inválido, `404` se não existir **ou for de
outra pessoa** (não revela que existe).

#### 👑 `GET /admin/orders?search=ana&page=1&pageSize=10`
Compras de **todos** os clientes, mais recentes primeiro, só para administrador (`401` sem login, `403`
para cliente). `search` (opcional) procura no nome ou no e-mail de quem comprou; `pageSize` vai de 1 a
100 (padrão 10). `200` com `{ items, page, pageSize, total, totalPages }`, onde cada item é uma compra no
formato acima mais `customer: { id, name, email }`. A paginação conta compras, não itens: primeiro busca a
página de compras (com o cliente) e depois os itens só dessas compras.

## Caminho de uma compra, da tela ao banco

1. **Tela** (`frontend/src/components/CartPanel.tsx`): sem login, o botão vira "Entrar para finalizar"
   (o carrinho continua salvo). Logado, "Finalizar compra" despacha o thunk `checkout` do Redux.
2. **Redux** (`frontend/src/store/ordersSlice.ts`): pega o token do `authSlice`, garante uma chave de
   idempotência para este carrinho, monta `{ items: [{ productId, quantity }] }` e chama
   `api.createOrder` (`frontend/src/lib/api.ts`), que faz `POST /orders` com os cabeçalhos
   `Authorization` e `Idempotency-Key`.
3. **Rota** (`backend/src/routes/orders.routes.ts`): o middleware `requireAuth`
   (`backend/src/middlewares/auth.ts`) confere o token e preenche `req.user`. Depois o corpo e o
   cabeçalho são validados com Zod (`backend/src/validation/orderSchemas.ts`). Inválido: 400.
4. **Serviço** (`backend/src/services/orderService.ts`):
   1. se a chave de idempotência já gerou uma compra deste usuário, devolve essa compra e para aqui;
   2. junta itens repetidos do mesmo produto;
   3. abre **uma transação** e faz `SELECT ... FOR UPDATE` nos produtos (trava as linhas, em ordem de id);
   4. confere se todos existem (senão 404) e se há estoque para todos (senão 409);
   5. calcula o total com os preços do banco, em centavos;
   6. grava `orders` (com o usuário e a chave) e `order_items` (com nome e preço unitário do momento);
   7. dá baixa no estoque (`UPDATE products SET stock = stock - n`).

   Qualquer erro no meio faz `ROLLBACK`: nada é gravado. Se tudo der certo, `COMMIT`.
5. **Volta para a tela**: em caso de sucesso, o carrinho é esvaziado, aparece o diálogo de confirmação
   e a lista de produtos é buscada de novo (mesma busca e página) para mostrar o estoque atualizado. Em
   caso de erro, aparece um alerta com a mensagem da API (que diz qual produto não tem estoque) e o
   carrinho se ajusta ao estoque novo.

## Decisões e por quê

- **Dinheiro em centavos (`INTEGER`)**. Inteiros não têm erro de arredondamento: `10 + 20 = 30`
  centavos. Só na tela dividimos por 100 para formatar em reais (`Intl.NumberFormat`). No formulário de
  admin, o texto "189,90" vira 18990 por manipulação de texto, sem passar por número decimal. A
  alternativa seria `DECIMAL(10,2)`, mas o Sequelize devolve `DECIMAL` como string e as contas em
  JavaScript precisariam de uma biblioteca de decimais.
- **Tudo ou nada com transação**. `sequelize.transaction(async (t) => ...)` faz `COMMIT` se a função
  terminar e `ROLLBACK` se ela lançar erro. Toda a validação de estoque é feita antes de gravar, e
  qualquer falha lança um `AppError`.
- **Concorrência com `SELECT ... FOR UPDATE`**. Duas compras do mesmo produto ao mesmo tempo: a
  segunda fica esperando a primeira terminar e então lê o estoque já atualizado. Travar sempre em
  ordem crescente de id evita deadlock entre compras com vários produtos. Como reforço, o banco tem um
  `CHECK (stock >= 0)`. Há um teste que dispara compras simultâneas para provar isso.
- **Idempotência com índice `UNIQUE (user_id, idempotency_key)`**. A verificação "essa chave já
  existe?" sozinha falharia com dois pedidos idênticos chegando juntos; o índice único faz o banco
  barrar o segundo (com `ROLLBACK`, sem mexer no estoque) e a API devolve a compra do primeiro. A chave
  só é gravada em compras que deram certo, então uma tentativa recusada por estoque pode ser repetida.
  No frontend, a chave muda sempre que o carrinho muda.
- **Login com JWT**. O token assinado (válido por 7 dias) vai no cabeçalho `Authorization`; a API não
  guarda sessão. Senhas são guardadas com hash `scrypt` (já vem no Node, sem dependência nativa) e
  comparadas em tempo constante. Login errado responde a mesma mensagem para e-mail inexistente e senha
  errada, para não revelar quem tem conta. O cadastro sempre cria `customer`.
- **Compra de outra pessoa responde 404**, não 403, para não revelar que aquele id existe.
- **Preço, nome e total sempre do backend**. O frontend manda só `productId` e `quantity`; campos a mais
  (como `priceCents`) são descartados pela validação. `order_items` guarda nome e preço unitário do
  momento da compra, então o histórico não muda se o produto for renomeado ou mudar de preço.
- **Status HTTP**: 400 entrada inválida, 401 sem login, 403 sem permissão, 404 não encontrado, 409
  conflito (falta de estoque, e-mail repetido), 201 criado.
- **Migrações com Umzug** (a mesma biblioteca usada pelo `sequelize-cli`), chamadas pelo próprio
  `server.ts` na subida. Assim o `docker compose up` basta, sem comando extra. Cada mudança no banco é
  uma migração nova; as antigas nunca são editadas.
- **`createApp()` separado do `server.ts`**: os testes usam o app Express direto com o Supertest.
- **Testes do backend contra PostgreSQL real**, em um banco separado (`mercado_test`). Um banco em
  memória (como SQLite) não reproduziria `FOR UPDATE`, índices únicos nem a transação do PostgreSQL.
- **Redux Toolkit** com quatro slices: `auth`, `products`, `cart` e `orders`. O carrinho escuta
  `fetchProducts.fulfilled` para atualizar preço/estoque e cortar quantidades que passaram do estoque.
- **Carrinho e sessão no localStorage**: continuam lá depois de recarregar a página.
- **Paginação no banco** (`LIMIT`/`OFFSET` com `findAndCountAll`), 6 produtos por página na loja.
- **Banco sem porta exposta** no `docker-compose.yml`, para não conflitar com um PostgreSQL já
  instalado na máquina.
- **Visual**: tema do MUI com fonte DM Sans, verde escuro, fundo creme e destaque amarelo; botões em
  caixa alta e cards arredondados; textos internos do MUI em português.

## Estrutura

```
backend/
  src/
    app.ts                 monta o Express (rotas + middlewares)
    server.ts              espera o banco, roda migrações/seed e abre a porta
    config/env.ts          variáveis de ambiente
    database/              conexão, migrações, seeds e o runner (Umzug)
    models/                Product, Order, OrderItem, User e relacionamentos
    routes/                rotas /auth, /products, /orders e /admin
    services/              regras de negócio (a compra fica em orderService.ts)
    validation/            schemas Zod da entrada
    middlewares/           autenticação (requireAuth/requireAdmin) e tratamento de erros
    utils/password.ts      hash de senha com scrypt
    errors/AppError.ts     erro com status HTTP
  tests/                   testes Jest + Supertest (helpers.ts prepara o banco)
frontend/
  src/
    app/                   páginas: / (loja), /historico, /entrar e /admin
    components/            cards, carrinho, diálogos, formulário de produto, cabeçalho
    store/                 Redux Toolkit (auth, products, cart, orders)
    lib/                   cliente da API e funções de dinheiro
    theme.ts               tema do MUI
  tests/                   testes Vitest + Testing Library
.github/workflows/ci.yml   CI no GitHub Actions
docker-compose.yml
render.yaml                deploy da API no Render
```

## Deploy (opcional)

O teste roda com `docker compose`, mas o projeto também está preparado para ficar online de graça:

| Parte | Serviço | Como |
| --- | --- | --- |
| Banco | [Neon](https://neon.tech) (PostgreSQL) | criar um projeto e copiar a *connection string* |
| API | [Render](https://render.com) | *New > Blueprint* apontando para este repositório (usa `render.yaml` e o `backend/Dockerfile`). Preencher `DATABASE_URL` (Neon), `ADMIN_PASSWORD` e `CORS_ORIGIN` (endereço da Vercel) |
| Tela | [Vercel](https://vercel.com) | importar o repositório com *Root Directory* `frontend` e a variável `NEXT_PUBLIC_API_URL` com o endereço da API no Render |

Com `DATABASE_URL` definida, a API conecta com SSL e roda migrações e seed sozinha na primeira subida.
Em produção, a API se recusa a subir sem `JWT_SECRET` (o `render.yaml` pede para o Render gerar um).
No plano gratuito, a API do Render "dorme" sem uso e a primeira requisição pode levar ~1 minuto.

## O que ficou faltando / faria com mais tempo

- Guardar o token em cookie `httpOnly` (mais protegido contra XSS do que o localStorage) e ter refresh token.
- Limitar tentativas de login (rate limiting) para dificultar força bruta.
- Na área de admin: excluir/desativar produtos e filtrar as compras por data.
- Testes de ponta a ponta (Playwright) cobrindo o fluxo completo no navegador.
- Pagamento de verdade e status do pedido (pago, enviado, entregue).

## Uso de IA

Usei o Claude (Anthropic) como apoio durante o desenvolvimento:

- **Onde**: estrutura inicial do backend e do frontend, migrações, o serviço de compra, autenticação,
  idempotência, os testes, o Docker, o CI e este README.
- **Como conferi**: li e entendi cada arquivo; rodei os testes automatizados do backend e do frontend
  (incluindo compras simultâneas e pedidos repetidos com a mesma chave); subi tudo com
  `docker compose up --build` do zero e testei na tela o fluxo completo (adicionar, alterar e remover
  itens, tentar passar do estoque, entrar na conta, comprar, ver o estoque baixar, provocar falta de
  estoque e ver a mensagem, conferir o histórico, cadastrar e editar produtos como admin). Também testei
  as rotas com dados inválidos.
