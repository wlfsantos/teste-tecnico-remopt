# Logs dos testes

Saída completa dos testes automatizados, gerada em 10/12/2026 a partir de um clone limpo do repositório
(commit `51e8b47`), com o banco zerado, usando os mesmos comandos do README principal:

| Arquivo | Comando | Resultado |
| --- | --- | --- |
| [`backend.log`](backend.log) | `docker compose run --rm backend npm test -- --verbose` | 59 testes passando (5 arquivos) |
| [`frontend.log`](frontend.log) | `docker build --target build -t mercado-web-build ./frontend` e `docker run --rm mercado-web-build npx vitest run --reporter=verbose` | 32 testes passando (5 arquivos) |

Cada push também roda os testes no GitHub Actions. Os logs de cada execução ficam na aba
[Actions](https://github.com/wlfsantos/teste-tecnico-remopt/actions) do repositório (clique numa execução
e depois no job "Backend" ou "Frontend").
