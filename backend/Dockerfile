FROM node:24-alpine

WORKDIR /app

# Instala as dependências primeiro (aproveita o cache do Docker quando só o código muda).
# Mantemos as devDependencies para poder rodar os testes dentro do container.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json jest.config.js ./
COPY src ./src
COPY tests ./tests

RUN npm run build

EXPOSE 4000

# Ao subir: espera o banco, roda migrações + seed e abre a API.
CMD ["npm", "start"]
