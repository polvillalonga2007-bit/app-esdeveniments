"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorBox, Field, Logo, inputClass, primaryButton } from "@/components/ui";
import { errorText, rpc } from "@/lib/supabase";
import { session } from "@/lib/session";
import { useStore } from "@/lib/store";

export default function Entrar() {
  const router = useRouter();
  const { reload } = useStore();
  const [mode, setMode] = useState<"login" | "registre">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r =
        mode === "login"
          ? await rpc<{ token: string }>("bq_login", { p_email: email, p_password: password })
          : await rpc<{ token: string }>("bq_register", { p_name: name, p_email: email, p_password: password });
      session.set(r.token);
      await reload();
      router.replace("/");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <main className="px-5 pb-10 pt-10">
      <Logo />
      <h1 className="mt-8 font-display text-[34px] font-bold leading-none tracking-tight">
        {mode === "login" ? "Entra a la teva banqueta" : "Crea el teu compte"}
      </h1>
      <p className="mt-2 text-muted">Plantilla, informes, partits, entrenaments i jugades del teu equip. Tot privat: només ho veus tu.</p>
      <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
        {mode === "registre" && (
          <Field label="El teu nom">
            <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="name" />
          </Field>
        )}
        <Field label="Correu electrònic">
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Contrasenya" hint={mode === "registre" ? "Mínim 8 caràcters." : undefined}>
          <input
            required
            type="password"
            minLength={mode === "registre" ? 8 : undefined}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>
        <ErrorBox>{error}</ErrorBox>
        <button disabled={busy} className={`${primaryButton} mt-2`}>{busy ? "Un moment…" : mode === "login" ? "Entrar" : "Crear compte"}</button>
        <button type="button" onClick={() => { setMode(mode === "login" ? "registre" : "login"); setError(""); }} className="text-center text-sm font-semibold text-brand">
          {mode === "login" ? "Primer cop? Crea el teu compte" : "Ja tens compte? Entra"}
        </button>
      </form>
    </main>
  );
}
