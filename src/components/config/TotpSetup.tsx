"use client";

import { useState, useTransition } from "react";
import {
  beginTotpSetupAction,
  confirmTotpSetupAction,
  disableTotpAction,
} from "@/app/auth/app/config/actions";

export function TotpSetup({ enabled }: { enabled: boolean }) {
  const [pending, start] = useTransition();
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  function startSetup() {
    start(async () => {
      const res = await beginTotpSetupAction();
      if ("error" in res) {
        setMsg(res.error);
        return;
      }
      setSetup({ secret: res.secret, qr: res.qr });
      setMsg("Escaneie o QR no app autenticador e confirme com o código.");
    });
  }

  return (
    <section className="rp-card grid gap-3 p-4">
      <h2 className="font-display text-xl font-black uppercase">2FA admin (TOTP)</h2>
      <p className="text-sm text-[var(--muted)]">
        Starter local com Google Authenticator / Authy. SMS/e-mail 2FA: TODO (provedor externo).
      </p>
      <p className="font-mono-label text-[var(--quartz)]">
        Status: {enabled ? "Ativo" : "Desligado"}
      </p>
      {!enabled ? (
        <button className="rp-btn rp-btn-primary w-fit" type="button" disabled={pending} onClick={startSetup}>
          {pending ? "Gerando…" : "Ativar 2FA"}
        </button>
      ) : (
        <form action={disableTotpAction}>
          <button className="rp-btn rp-btn-ghost" type="submit">
            Desativar 2FA
          </button>
        </form>
      )}
      {setup ? (
        <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="QR TOTP" width={180} height={180} className="rounded bg-[#f6f3ee]" />
          <div className="grid gap-2">
            <p className="break-all font-mono text-xs text-[var(--muted)]">Secret: {setup.secret}</p>
            <form
              action={async (fd) => {
                const res = await confirmTotpSetupAction(fd);
                if (res && "error" in res && res.error) setMsg(res.error);
                else {
                  setMsg("2FA ativado.");
                  setSetup(null);
                }
              }}
              className="flex flex-wrap gap-2"
            >
              <input className="rp-input max-w-[140px]" name="totp" inputMode="numeric" placeholder="000000" required />
              <button className="rp-btn rp-btn-primary" type="submit">
                Confirmar
              </button>
            </form>
          </div>
        </div>
      ) : null}
      {msg ? <p className="text-sm text-[var(--muted)]">{msg}</p> : null}
    </section>
  );
}
