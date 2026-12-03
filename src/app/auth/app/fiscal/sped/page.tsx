import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { GovStubPanel } from "@/components/GovStubPanel";

export default async function SpedStubPage() {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "fiscal")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black uppercase">SPED (rascunho)</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Layout demo a partir dos lançamentos locais. Não é arquivo oficial PVA.
          </p>
        </div>
        <a className="rp-btn rp-btn-primary text-sm" href="/api/gov/sped">
          Baixar rascunho .txt
        </a>
      </header>
      <GovStubPanel modulo="fiscal" />
      <section className="rp-card p-4 text-sm text-[var(--muted)]">
        <p className="font-mono-label text-[var(--quartz)]">TODO externo</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Validar no PVA SPED Contábil / ECD-ECF.</li>
          <li>Certificado A1/A3 e transmissão ao governo — API externa.</li>
        </ul>
      </section>
    </div>
  );
}
