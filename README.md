# Brev.ly

Aplicacao FullStack de encurtador de URL com frontend React/Vite e backend Fastify/PostgreSQL.

## Stack

- Monorepo com pnpm workspaces
- Frontend: React, Vite, TanStack Query, TanStack Router e Tailwind CSS v4
- Backend: Node.js, Fastify, Drizzle ORM e PostgreSQL
- Local database: Docker Compose com Postgres
- Deploy sugerido: frontend em S3/CloudFront, backend no Render e banco no Neon

## Rodando localmente

```bash
pnpm install
docker compose up -d
cp back/.env.example back/.env
cp front/.env.example front/.env
pnpm --filter back db:generate
pnpm --filter back db:migrate
pnpm dev
```

Frontend: http://localhost:5173

Backend: http://localhost:3333

## Scripts

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

## Variaveis principais

Backend:

- `DATABASE_URL`
- `PORT`
- `APP_BASE_URL`
- `FRONTEND_URL`

Frontend:

- `VITE_API_URL`

