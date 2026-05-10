# Brev.ly

Brev.ly e uma aplicacao FullStack para encurtamento de URLs. O projeto foi desenvolvido como desafio pratico cobrindo frontend, backend, banco de dados, geracao de relatorios e deploy em servicos cloud.

O objetivo principal e permitir que um usuario crie links encurtados, visualize apenas os seus proprios links, acompanhe acessos, remova registros e baixe um CSV publicado por CDN.

## Arquitetura

O repositorio usa monorepo com `pnpm workspaces`:

```txt
brevly/
  web/      SPA React com Vite
  server/   API Fastify com Drizzle e Postgres
```

Fluxo principal:

1. O browser gera um `clientId` anonimo e salva no `localStorage`.
2. O usuario cria um link pela pagina raiz `/`.
3. O frontend envia `x-client-id` para a API.
4. O backend salva o link associado ao `owner_id`.
5. A listagem mostra apenas os links daquele browser.
6. O link curto aponta para o frontend, por exemplo `https://app.com/rocket`.
7. A pagina `/:shortCode` consulta a API, incrementa o acesso e redireciona para a URL original.
8. A exportacao gera um CSV com nome aleatorio, envia para S3 e retorna uma URL CDN.

## Stack

Frontend:

- TypeScript
- React
- Vite sem framework
- TanStack Router
- TanStack Query
- Tailwind CSS v4
- Lucide React

Backend:

- TypeScript
- Node.js
- Fastify
- Drizzle ORM
- PostgreSQL
- AWS SDK para upload dos CSVs em S3

Infra:

- Neon PostgreSQL
- Render para API
- Amazon S3 + CloudFront para frontend e arquivos CSV
- GitHub Actions para CI/CD

## Backend

A API segue a divisao:

```txt
route -> controller -> service -> repository -> database
```

Endpoints principais:

```txt
POST   /links                    Cria um link
GET    /links                    Lista links do browser atual
DELETE /links/:id                Remove link do browser atual
GET    /links/export             Gera CSV e retorna URL CDN
GET    /links/resolve/:shortCode Resolve URL, registra acesso e retorna originalUrl
GET    /:shortCode               Redirect direto pela API, mantido como compatibilidade
GET    /health                   Health check
```

O banco possui duas tabelas principais:

- `links`: URL original, short code, dono anonimo (`owner_id`) e data de criacao.
- `access_logs`: eventos de acesso vinculados a cada link.

O short code e unico globalmente. A listagem e filtrada por `owner_id`, com indice para manter a consulta performatica.

## Frontend

A aplicacao possui tres experiencias principais:

- `/`: formulario de cadastro e secao “Meus links”.
- `/:shortCode`: resolve o link na API e redireciona.
- Not found: exibida quando o short code nao existe ou a rota e invalida.

O frontend usa:

- estados de loading;
- empty state;
- feedback de erro;
- bloqueio de acoes durante mutations;
- botoes com icones;
- layout responsivo.

## CSV via CDN

Ao solicitar o relatorio, a API:

1. Busca apenas os links do `x-client-id`.
2. Gera um CSV com URL original, URL encurtada, contagem de acessos e data de criacao.
3. Cria um nome aleatorio, como `reports/abc123.csv`.
4. Faz upload para S3.
5. Retorna uma URL publica baseada no CloudFront.

Esse fluxo atende ao requisito de disponibilizar o CSV por uma CDN.

## Variaveis de Ambiente

`server/.env.example`:

```env
PORT="3333"
DATABASE_URL="postgres://brevly:brevly@localhost:5432/brevly"
APP_BASE_URL="http://localhost:3333"
FRONTEND_URLS="http://localhost:5173"
SHORT_URL_BASE="http://localhost:5173"
AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID=""
AWS_SECRET_ACCESS_KEY=""
AWS_S3_REPORTS_BUCKET=""
AWS_CDN_PUBLIC_URL=""
```

`web/.env.example`:

```env
VITE_FRONTEND_URL="http://localhost:5173"
VITE_BACKEND_URL="http://localhost:3333"
```

Em producao:

- `SHORT_URL_BASE` deve apontar para o dominio do frontend, normalmente CloudFront.
- `FRONTEND_URLS` deve conter as origens liberadas por CORS.
- `AWS_CDN_PUBLIC_URL` deve apontar para a URL publica de onde os CSVs serao acessados.

## Rodando Localmente

Instale as dependencias:

```bash
pnpm install
```

Crie os arquivos de ambiente:

```bash
cp server/.env.example server/.env
cp web/.env.example web/.env
```

Com Postgres local:

```bash
docker compose up -d
pnpm --filter server db:migrate
pnpm dev
```

Com Neon:

```bash
pnpm --filter server db:migrate
pnpm dev
```

URLs locais:

```txt
Web:    http://localhost:5173
Server: http://localhost:3333
Health: http://localhost:3333/health
```

## Scripts

Monorepo:

```bash
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

Server:

```bash
pnpm --filter server dev
pnpm --filter server db:generate
pnpm --filter server db:migrate
```

Web:

```bash
pnpm --filter web dev
pnpm --filter web build
```

## Deploy

Backend no Render:

- O servico usa `server/`.
- O start da raiz delega para o workspace `server`.
- Configure `DATABASE_URL`, `SHORT_URL_BASE`, `FRONTEND_URLS` e as variaveis AWS.

Frontend na AWS:

- GitHub Actions builda `web/dist`.
- O conteudo e enviado para S3.
- CloudFront serve a aplicacao em HTTPS.
- A invalidacao do CloudFront e executada apos cada deploy.

Secrets/vars esperados no GitHub:

```env
VITE_FRONTEND_URL
VITE_BACKEND_URL
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
AWS_S3_BUCKET
AWS_CLOUDFRONT_DISTRIBUTION_ID
AWS_REGION
```

## Qualidade

O projeto possui:

- TypeScript em modo estrito.
- ESLint.
- Vitest.
- Drizzle migrations.
- Dockerfile para o backend.
- CI com lint, typecheck e build.

Testes atuais cobrem regras centrais do backend, como criacao, validacao, duplicidade, listagem por dono anonimo, registro de acesso e exportacao CSV via storage.

