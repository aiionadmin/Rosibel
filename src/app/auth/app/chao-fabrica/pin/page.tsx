import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { canAccess } from "@/lib/rbac";
import { pinLoginAction } from "./actions";

export default async function PinPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/auth");
  if (!canAccess(session.perfil, "chao-fabrica")) {
    return <p className="text-[var(--muted)]">Sem permissão.</p>;
  }
  const sp = await searchParams;

  return (
    <div className="mx-auto grid max-w-sm gap-4 py-10">
      <h1 className="font-display text-center text-4xl font-black uppercase">Quiosque</h1>
      <p className="text-center text-sm text-[var(--muted)]">PIN de 4 dígitos do operador</p>
      {sp.erro ? (
        <p className="text-center text-sm text-red-300" role="alert">
          PIN inválido
        </p>
      ) : null}
      <form action={pinLoginAction} className="grid gap-3">
        <input
          className="rp-input text-center text-3xl tracking-[0.4em]"
          name="pin"
          inputMode="numeric"
          maxLength={4}
          pattern="[0-9]{4}"
          required
          autoFocus
          placeholder="••••"
        />
        <button className="rp-btn rp-btn-primary py-5 text-xl" type="submit">
          Entrar
        </button>
      </form>
      <p className="text-center text-xs text-[var(--muted)]">Demo: José Operador PIN 1234</p>
    </div>
  );
}
