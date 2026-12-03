import { listGovStubs, type GovStub } from "@/lib/integracoes-gov";

export function GovStubPanel({ modulo }: { modulo: GovStub["modulo"] }) {
  const stubs = listGovStubs(modulo);
  if (!stubs.length) return null;
  return (
    <section className="rp-card p-4">
      <h2 className="font-display mb-2 text-xl font-black uppercase">Integrações (stubs)</h2>
      <div className="grid gap-3">
        {stubs.map((s) => (
          <article key={s.id} className="rounded border border-white/10 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-black uppercase">{s.nome}</h3>
              <span className="font-mono-label text-[var(--quartz)]">{s.status}</span>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">{s.descricao}</p>
            <pre className="mt-2 overflow-x-auto rounded bg-black/30 p-2 font-mono text-[0.65rem] text-[var(--muted)]">
              {JSON.stringify(s.payloadExemplo, null, 2)}
            </pre>
            <p className="mt-2 text-xs text-[var(--quartz)]">TODO: {s.todo}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
