/**
 * Dry-run da migração SQLite → Postgres.
 * Não altera dados nem conecta a Postgres remoto.
 *
 * Uso: npm run db:pg:dry-run
 */
import { execSync } from "child_process";
import { existsSync, readFileSync, statSync } from "fs";
import { resolve } from "path";
import { PrismaClient } from "@prisma/client";

const root = resolve(__dirname, "..");
const sqliteSchema = resolve(root, "prisma/schema.prisma");
const pgSchema = resolve(root, "prisma/schema.postgres.prisma");
const rls = resolve(root, "prisma/rls-starter.sql");
const dbFile = resolve(root, "prisma/dev.db");

function ok(msg: string) {
  console.log(`✓ ${msg}`);
}
function warn(msg: string) {
  console.log(`! ${msg}`);
}
function step(n: number, msg: string) {
  console.log(`\n[${n}] ${msg}`);
}

async function main() {
  console.log("=== Postgres migrate dry-run (Rosibel ERP) ===");
  console.log("Nenhuma escrita em Postgres. Somente checagens locais.\n");

  step(1, "Arquivos de schema");
  if (!existsSync(pgSchema)) throw new Error("Falta prisma/schema.postgres.prisma");
  ok(`schema.postgres.prisma (${statSync(pgSchema).size} bytes)`);
  if (!existsSync(rls)) warn("rls-starter.sql ausente");
  else ok("rls-starter.sql presente");

  const pg = readFileSync(pgSchema, "utf8");
  const sqlite = readFileSync(sqliteSchema, "utf8");
  if (!pg.includes('provider = "postgresql"')) throw new Error("schema.postgres sem provider postgresql");
  if (!sqlite.includes('provider = "sqlite"')) warn("schema.prisma local não está em sqlite?");
  ok("providers ok (sqlite local / postgres espelho)");

  step(2, "prisma validate (schema postgres)");
  try {
    execSync(`npx prisma validate --schema "${pgSchema}"`, {
      cwd: root,
      stdio: "pipe",
      env: { ...process.env, DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/rosibel_dry" },
    });
    ok("prisma validate — schema.postgres.prisma");
  } catch (e) {
    console.error(String(e));
    throw new Error("validate falhou");
  }

  step(3, "Contagens atuais no SQLite (fonte)");
  if (!existsSync(dbFile)) {
    warn("prisma/dev.db não encontrado — rode npm run db:reset antes");
  } else {
    const prisma = new PrismaClient();
    try {
      const counts = {
        empresas: await prisma.empresa.count(),
        usuarios: await prisma.usuario.count(),
        negocios: await prisma.negocio.count(),
        pedidos: await prisma.pedido.count(),
        chapas: await prisma.chapa.count(),
        planosCorte: await prisma.planoCorte.count(),
        funcionarios: await prisma.funcionario.count(),
      };
      console.table(counts);
      ok("leituras SQLite ok");
    } finally {
      await prisma.$disconnect();
    }
  }

  step(4, "Checklist (não executado neste dry-run)");
  const checklist = [
    "Backup do SQLite / dump JSON se houver dados reais",
    "Definir DATABASE_URL Postgres (Supabase/Neon/etc.)",
    "cp prisma/schema.postgres.prisma prisma/schema.prisma  (ou --schema)",
    "npx prisma db push && npm run db:seed  (ou ETL)",
    "Aplicar prisma/rls-starter.sql e ajustar claims JWT",
    "Smoke: login, kanban, vitrine, TV",
    "Point AUTH_SECRET / cookies secure em produção",
  ];
  checklist.forEach((c, i) => console.log(`  ${i + 1}. ${c}`));

  step(5, "Resultado");
  ok("Dry-run concluído — pronto para migração manual quando houver Postgres.");
  console.log("\nVer também: docs/postgres.md\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
