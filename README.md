# Rosibel Pedras — Site + ERP

Site institucional estático (`public/`) e ERP funcional em `/auth` (Next.js + Prisma/SQLite).

## ERP local

```bash
cp .env.example .env   # se necessário
npm install
npm run db:reset       # schema + seed demo
npm run dev
```

- Login: http://localhost:3000/auth  
- Demo: `admin@rosibel.local` / `admin123`  
- Site estático: http://localhost:3000/index.html · `/links/`

## Perfis demo

| E-mail | Senha | Perfil |
|---|---|---|
| admin@rosibel.local | admin123 | Administrador |
| vendedor@rosibel.local | demo1234 | Vendedor |
| producao@rosibel.local | demo1234 | Gerente produção |
| financeiro@rosibel.local | demo1234 | Financeiro |
| rh@rosibel.local | demo1234 | RH |

## Postgres

Caminho de migração e RLS: [`docs/postgres.md`](docs/postgres.md). Schema espelho: `prisma/schema.postgres.prisma`.

```bash
npm run db:pg:dry-run   # valida schema + checklist sem Postgres remoto
```

Stubs SPED/eSocial/PJe: [`docs/integracoes-gov.md`](docs/integracoes-gov.md).

## Testes

```bash
npm test
```

CI GitHub Actions: `.github/workflows/ci.yml` (test + build).

Produção: https://rosibel.leadacademy.com.br (site + ERP). Notas: [`docs/deploy-vps.md`](docs/deploy-vps.md).

Não commitar `.env` nem `prisma/dev.db`. Deploy VPS só sob pedido explícito.
