import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { brl } from "@/lib/format";
import { aprovarProjetoPortalAction, abrirAssistenciaPortalAction } from "./actions";

export default async function PortalClientePublicoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const pedido = await prisma.pedido.findFirst({
    where: { tokenPortal: token },
    include: {
      negocio: { include: { etapa: true, contato: true } },
      projetos: { include: { arquivos: true } },
      titulos: { orderBy: { vencimento: "asc" } },
      entregas: true,
      chamados: true,
      empresa: true,
    },
  });
  if (!pedido) notFound();

  const projeto = pedido.projetos[0];

  return (
    <div className="min-h-dvh bg-[var(--slate-900)] text-[var(--bone)]">
      <div className="mx-auto max-w-2xl px-4 py-10">
        <p className="font-display text-4xl font-black uppercase">Rosibel</p>
        <p className="font-mono-label mt-2 text-[var(--quartz)]">Portal do cliente</p>
        <p className="mt-2 text-sm text-[var(--muted)]">{pedido.empresa.nome}</p>

        <article className="rp-card mt-8 p-5">
          <div className="font-mono-label text-[var(--quartz)]">{pedido.numero}</div>
          <h1 className="font-display mt-1 text-3xl font-black uppercase">
            {pedido.negocio?.titulo || "Seu pedido"}
          </h1>
          <p className="mt-3 text-[var(--muted)]">
            Etapa:{" "}
            <b className="text-[var(--bone)]">
              {pedido.negocio?.etapa.nome || pedido.status}
            </b>
          </p>
          <p className="text-sm text-[var(--muted)]">
            Previsão:{" "}
            {pedido.dataPrometida
              ? pedido.dataPrometida.toLocaleDateString("pt-BR")
              : "a combinar"}
          </p>
          <p className="mt-2 text-sm">Total: {brl(pedido.valorTotal)}</p>
        </article>

        <section className="rp-card mt-4 p-5">
          <h2 className="font-display text-xl font-black uppercase">Parcelas</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {pedido.titulos.map((t) => (
              <li key={t.id} className="flex justify-between border-b border-white/10 pb-2">
                <span>
                  {t.descricao}
                  <span className="text-[var(--muted)]">
                    {" "}
                    · {t.vencimento.toLocaleDateString("pt-BR")}
                  </span>
                </span>
                <span>
                  {brl(t.valor)} · {t.status}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--muted)]">
            TODO: link Pix/boleto/cartão via gateway + webhook.
          </p>
        </section>

        {pedido.entregas.length ? (
          <section className="rp-card mt-4 p-5">
            <h2 className="font-display text-xl font-black uppercase">Entrega</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {pedido.entregas.map((e) => (
                <li key={e.id} className="border-b border-white/10 pb-2">
                  <div>
                    Status: <b>{e.status}</b>
                    {e.aceiteAssinado ? " · aceite registrado" : ""}
                  </div>
                  <div className="text-[var(--muted)]">
                    {e.dataAgendada
                      ? e.dataAgendada.toLocaleDateString("pt-BR")
                      : "data a combinar"}
                    {e.freteiro ? ` · ${e.freteiro}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {projeto ? (
          <section className="rp-card mt-4 p-5">
            <h2 className="font-display text-xl font-black uppercase">Projeto</h2>
            <p className="mt-2 text-sm">
              {projeto.nome} · {projeto.status}
            </p>
            <ul className="mt-2 text-sm text-[var(--muted)]">
              {projeto.arquivos.map((a) => (
                <li key={a.id}>
                  {a.tipo}: {a.nome}
                </li>
              ))}
            </ul>
            {projeto.status !== "APROVADO" ? (
              <form
                action={aprovarProjetoPortalAction.bind(null, token)}
                className="mt-4 grid gap-2"
              >
                <input className="rp-input" name="nome" placeholder="Seu nome" required />
                <button className="rp-btn rp-btn-primary" type="submit">
                  Aprovar projeto
                </button>
              </form>
            ) : (
              <p className="mt-3 text-sm text-[#9ed9a6]">
                Aprovado por {projeto.aprovadoNome} em{" "}
                {projeto.aprovadoEm?.toLocaleString("pt-BR")}
              </p>
            )}
          </section>
        ) : null}

        <section className="rp-card mt-4 p-5">
          <h2 className="font-display text-xl font-black uppercase">Assistência</h2>
          <form action={abrirAssistenciaPortalAction.bind(null, token)} className="mt-3 grid gap-2">
            <input className="rp-input" name="titulo" placeholder="Assunto" required />
            <textarea className="rp-input" name="descricao" rows={3} placeholder="Descreva o problema" />
            <button className="rp-btn rp-btn-ghost" type="submit">
              Abrir chamado
            </button>
          </form>
          {pedido.chamados.length ? (
            <ul className="mt-3 text-sm text-[var(--muted)]">
              {pedido.chamados.map((c) => (
                <li key={c.id}>
                  {c.titulo} · {c.status}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>
    </div>
  );
}
