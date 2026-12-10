# Conecta Mercado: mini mercado online

Teste técnico de estágio em desenvolvimento web. Uma lojinha de tecnologia e conectividade do dia a dia
(roteador Wi-Fi, chip 5G, cabos, carregador, fone, power bank...). A pessoa vê os produtos, monta o
carrinho e finaliza a compra; a compra é gravada no banco e o estoque diminui.

| Camada | Tecnologia |
| --- | --- |
| Backend | Node.js 24, TypeScript, Express 5 |
| Banco | PostgreSQL 17, Sequelize 6 (migrações com Umzug) |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, MUI 9, Redux Toolkit |
| Ambiente | Docker e Docker Compose |
| Testes | Jest + Supertest, rodando contra um PostgreSQL de verdade |

## Como rodar

Só é preciso ter o Docker instalado. Na raiz do repositório:

```bash
docker compose up --build
```

| O quê | Endereço |
| --- | --- |
| Tela (frontend) | http://localhost:3000 |
| API (backend) | http://localhost:4000 (ex.: http://localhost:4000/products) |

Na subida, a API espera o banco ficar pronto, **roda as migrações** (cria as tabelas) e **roda o seed**
(12 produtos com estoques variados, 2 deles esgotados). Migrações e seed ficam registrados no banco
(`SequelizeMeta` e `SequelizeData`), então não rodam de novo nas próximas subidas.

Para começar do zero (apagar o banco): `docker compose down -v`.

## Como rodar os testes

Com o banco rodando (por exemplo, depois do `docker compose up`), em outro terminal:

```bash
docker compose run --rm backend npm test
```

Os testes usam um banco separado, `mercado_test`, criado automaticamente, então não mexem nos
produtos e compras da aplicação. O que é testado (`backend/tests/orders.test.ts`):

- compra com sucesso diminui o estoque e grava compra + itens com o preço unitário;
- `0,10 + 0,20 = 0,30` sem erro de arredondamento;
- preço/total enviados pelo frontend são ignorados;
- compra recusada por falta de estoque (409) **não altera nada** no banco, nem o estoque dos outros itens;
- produto esgotado é recusado;
- 6 compras simultâneas de um produto com 2 unidades: exatamente 2 passam e o estoque termina em 0;
- dados inválidos (carrinho vazio, quantidade zero/negativa/decimal/texto, sem `productId`, JSON
  malformado) respondem 400; produto inexistente responde 404; nada é gravado;
- histórico lista compras com data, total e itens e mantém o preço da época;
- listagem e busca de produtos.

## Rotas da API

Todas as respostas são JSON. Valores em dinheiro são **inteiros em centavos** (`18990` = R$ 189,90).
Erros sempre vêm no formato `{ "error": "mensagem", "details": ... }`.

### `GET /health`
Verifica se a API está no ar. Resposta `200`: `{ "status": "ok" }`.

### `GET /products?search=texto`
Lista os produtos em ordem alfabética. `search` é opcional (busca por parte do nome, sem diferenciar
maiúsculas).

Resposta `200`:
```json
[{ "id": 7, "name": "Fone de ouvido Bluetooth", "priceCents": 18990, "stock": 3 }]
```

### `POST /orders`
Finaliza a compra. Recebe só os ids e as quantidades; **preço e total são calculados no backend**.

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
| 400 | carrinho vazio, quantidade ≤ 0 ou não inteira, campos faltando, JSON inválido | `"O carrinho está vazio."` |
| 404 | algum produto não existe | `"Produto não encontrado (id: 999)."` |
| 409 | falta estoque em algum item (nada é gravado) | `"Estoque insuficiente para \"Fone de ouvido Bluetooth\" (disponível: 3, pedido: 5)."` |

No 409, `details.products` traz a lista `{ productId, productName, available, requested }` de cada
produto sem estoque suficiente.

### `GET /orders`
Histórico de compras, mais recentes primeiro. Resposta `200`: lista no mesmo formato do `POST /orders`.

### `GET /orders/:id`
Uma compra. `200` com a compra, `400` se o id for inválido, `404` se não existir.

## Caminho de uma compra, da tela ao banco

1. **Tela** (`frontend/src/components/CartPanel.tsx`): o botão "Finalizar compra" despacha o thunk
   `checkout` do Redux.
2. **Redux** (`frontend/src/store/ordersSlice.ts`): monta `{ items: [{ productId, quantity }] }` a
   partir do carrinho e chama `api.createOrder` (`frontend/src/lib/api.ts`), que faz `POST /orders`.
3. **Rota** (`backend/src/routes/orders.routes.ts`): valida o corpo com Zod
   (`backend/src/validation/orderSchemas.ts`). Se for inválido, o middleware de erros responde 400.
4. **Serviço** (`backend/src/services/orderService.ts`), dentro de **uma transação**:
   1. junta itens repetidos do mesmo produto;
   2. `SELECT ... FOR UPDATE` nos produtos (trava as linhas, em ordem de id);
   3. confere se todos existem (senão 404) e se há estoque para todos (senão 409);
   4. calcula o total com os preços do banco, em centavos;
   5. grava `orders` e `order_items` (com o preço unitário do momento);
   6. dá baixa no estoque (`UPDATE products SET stock = stock - n`).

   Qualquer erro no meio faz `ROLLBACK`: nada é gravado. Se tudo der certo, `COMMIT`.
5. **Volta para a tela**: em caso de sucesso, o carrinho é esvaziado (reducer do `cartSlice` ouvindo
   `checkout.fulfilled`), aparece o diálogo de confirmação e a lista de produtos é buscada de novo para
   mostrar o estoque atualizado. Em caso de erro, aparece um alerta com a mensagem da API (que diz qual
   produto não tem estoque) e o estoque exibido também é atualizado.

## Decisões e por quê

- **Dinheiro em centavos (`INTEGER`)**. Inteiros não têm erro de arredondamento: `10 + 20 = 30`
  centavos. Só na tela dividimos por 100 para formatar em reais (`Intl.NumberFormat`). A alternativa
  seria `DECIMAL(10,2)`, mas o Sequelize devolve `DECIMAL` como string e as contas em JavaScript
  precisariam de uma biblioteca de decimais.
- **Tudo ou nada com transação**. `sequelize.transaction(async (t) => ...)` faz `COMMIT` se a função
  terminar e `ROLLBACK` se ela lançar erro. Toda a validação de estoque é feita antes de gravar, e
  qualquer falha lança um `AppError`.
- **Concorrência com `SELECT ... FOR UPDATE`**. Duas compras do mesmo produto ao mesmo tempo: a
  segunda fica esperando a primeira terminar e então lê o estoque já atualizado. Travar sempre em
  ordem crescente de id evita deadlock entre compras com vários produtos. Como reforço, o banco tem um
  `CHECK (stock >= 0)`: mesmo com um bug no código, o PostgreSQL recusa estoque negativo. Há um teste
  que dispara compras simultâneas para provar isso.
- **Preço e total sempre do backend**. O frontend manda só `productId` e `quantity`; campos a mais
  (como `priceCents`) são descartados pela validação.
- **Preço unitário gravado no item**. `order_items.unit_price_cents` guarda o preço do momento da
  compra, então o histórico não muda se o preço do produto mudar.
- **Status HTTP**: 400 para entrada inválida, 404 para produto inexistente, 409 (conflito) para falta
  de estoque, 201 para compra criada.
- **Migrações com Umzug** (a mesma biblioteca usada pelo `sequelize-cli`), chamadas pelo próprio
  `server.ts` na subida. Assim o `docker compose up` basta, sem comando extra.
- **`createApp()` separado do `server.ts`**: os testes usam o app Express direto com o Supertest, sem
  abrir porta.
- **Testes contra PostgreSQL real**, em um banco separado (`mercado_test`). Um banco em memória (como
  SQLite) não reproduziria `FOR UPDATE` nem a transação do PostgreSQL.
- **Redux Toolkit** com três slices: `products`, `cart` e `orders`. O carrinho escuta
  `fetchProducts.fulfilled` para atualizar preço/estoque e cortar quantidades que passaram do estoque, e
  escuta `checkout.fulfilled` para se esvaziar.
- **Carrinho no localStorage** (extra): continua lá depois de recarregar a página.
- **Busca por nome** (extra), feita no backend com `ILIKE`.
- **Banco sem porta exposta** no `docker-compose.yml`, para não conflitar com um PostgreSQL já
  instalado na máquina.
- **Visual**: tema do MUI com fonte DM Sans, verde escuro, fundo creme e destaque amarelo; botões em
  caixa alta e cards arredondados.

## Estrutura

```
backend/
  src/
    app.ts                 monta o Express (rotas + middlewares)
    server.ts              espera o banco, roda migrações/seed e abre a porta
    config/env.ts          variáveis de ambiente
    database/              conexão, migrações, seed e o runner (Umzug)
    models/                Product, Order, OrderItem e relacionamentos
    routes/                rotas /products e /orders
    services/              regras de negócio (a compra fica em orderService.ts)
    validation/            schemas Zod da entrada
    middlewares/           tratamento de erros
    errors/AppError.ts     erro com status HTTP
  tests/                   testes Jest + Supertest
frontend/
  src/
    app/                   páginas: / (loja) e /historico
    components/            cards de produto, carrinho, diálogo, cabeçalho
    store/                 Redux Toolkit (products, cart, orders)
    lib/                   cliente da API e formatação de dinheiro
    theme.ts               tema do MUI
docker-compose.yml
```

## O que ficou faltando / faria com mais tempo

- Tela de administração para cadastrar e editar produtos.
- Paginação da lista de produtos.
- Testes no frontend (React Testing Library para o carrinho e o `cartSlice`).
- Guardar o nome do produto no item da compra (hoje o histórico busca o nome atual do produto).
- Usuários/autenticação, para cada pessoa ver só as próprias compras.
- Chave de idempotência no `POST /orders`, para um duplo clique ou nova tentativa de rede não gerar
  duas compras.
- Pipeline de CI rodando os testes a cada push.

## Uso de IA

Usei o Claude (Anthropic) como apoio durante o desenvolvimento:

- **Onde**: estrutura inicial do backend e do frontend, migrações, o serviço de compra, os testes,
  o Docker e este README.
- **Como conferi**: li e entendi cada arquivo; rodei os testes automatizados (incluindo o de compras
  simultâneas); subi tudo com `docker compose up --build` do zero e testei na tela o fluxo completo
  (adicionar, alterar e remover itens, tentar passar do estoque, comprar, ver o estoque baixar, provocar
  falta de estoque e ver a mensagem, conferir o histórico). Também testei as rotas com dados inválidos.
