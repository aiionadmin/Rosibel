-- RLS starter para Postgres/Supabase (aplicar após migrar o schema).
-- Ajuste o claim de empresa conforme seu JWT (exemplo: request.jwt.claims -> empresa_id).
-- Com o auth atual do ERP (cookie JWT próprio), RLS é defesa em profund; a app já filtra por empresaId.

ALTER TABLE "Negocio" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Pedido" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Orcamento" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Usuario" ENABLE ROW LEVEL SECURITY;

-- Exemplo: política por claim (Supabase). Substitua pela função/claim real.
-- CREATE POLICY negocio_empresa ON "Negocio"
--   USING ("empresaId" = (auth.jwt() ->> 'empresa_id'));

-- Placeholder: negar acesso direto anônimo (rode uma vez; ignore erro se já existir)
-- DROP POLICY IF EXISTS negocio_deny_anon ON "Negocio";
-- CREATE POLICY negocio_deny_anon ON "Negocio" FOR ALL TO anon USING (false);

-- TODO: policies authenticated por empresa_id + service_role bypass
