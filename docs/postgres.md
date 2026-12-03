# Caminho SQLite → Postgres / Supabase

Hoje o ERP roda em **SQLite** (`DATABASE_URL=file:./dev.db`) para demo local sem secrets.

## Schema readiness

- Modelos Prisma usam tipos portáveis (`String`, `Float`, `DateTime`, `Boolean`, `cuid`).
- Cópia pronta para Postgres: `prisma/schema.postgres.prisma` (mesmo domínio).
- RLS starter (policies exemplo): `prisma/rls-starter.sql` — aplicar **depois** de migrar e criar roles.

## Trocar o provider

1. Backup do SQLite (opcional dump JSON via seed reverso).
2. Apontar `DATABASE_URL` para Postgres, ex.:
   ```
   DATABASE_URL="postgresql://USER:PASS@HOST:5432/rosibel?sslmode=require"
   ```
3. Usar o schema Postgres:
   ```bash
   cp prisma/schema.postgres.prisma prisma/schema.prisma
   npx prisma db push
   npm run db:seed
   ```
   Ou: `npx prisma db push --schema prisma/schema.postgres.prisma` (mantenha o client gerado alinhado).

4. Rodar `prisma/rls-starter.sql` no SQL editor do Supabase/Postgres (ajusta claims JWT conforme seu auth).

## Dual-db notes

| Ambiente | Provider | Observação |
|---|---|---|
| Dev local / cloud agent | SQLite | Default atual |
| Staging / produção | Postgres | Trocar schema + URL; **não** misturar providers no mesmo `schema.prisma` |

Não há dual-write automático. Migração de dados: reseed ou ETL pontual. RLS multiempresa depende de `empresa_id` já presente em todas as tabelas de negócio.

## Dry-run (sem Postgres)

```bash
npm run db:pg:dry-run
```

O script `scripts/postgres-migrate-dry-run.ts`:

1. Confere `schema.postgres.prisma` + `rls-starter.sql`
2. Roda `prisma validate` no schema Postgres (URL dummy)
3. Lê contagens do SQLite local
4. Imprime checklist de migração **sem** conectar a um Postgres real

## Auth

O ERP usa JWT próprio (cookie httpOnly), não Supabase Auth. RLS no Postgres só protege acesso direto ao banco; a app continua filtrando por `session.empresaId`.
