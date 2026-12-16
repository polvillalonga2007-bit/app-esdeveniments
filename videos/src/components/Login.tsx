"use client";

import { useState } from "react";

export default function Login({ configurada }: { configurada: boolean }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState("");
  const [enviant, setEnviant] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setEnviant(true);
    setError("");
    const r = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contrasenya: pw }),
    });
    if (r.ok) location.reload();
    else {
      setError(((await r.json().catch(() => ({}))) as { missatge?: string }).missatge || "Error");
      setEnviant(false);
    }
  }

  return (
    <main className="login">
      <div className="login__box">
        <p className="marca">
          <span className="marca__punt" /> Fotograma
        </p>
        <h1>Vídeos amb IA, només per a tu</h1>
        {configurada ? (
          <form onSubmit={entrar}>
            <label htmlFor="pw">Contrasenya</label>
            <input
              id="pw"
              type="password"
              autoComplete="current-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoFocus
            />
            {error && <p className="error" role="alert">{error}</p>}
            <button className="boto boto--primari" disabled={enviant || !pw}>
              {enviant ? "Entrant…" : "Entrar"}
            </button>
          </form>
        ) : (
          <div className="avis">
            <p>
              <strong>Falta posar la contrasenya d&apos;accés.</strong> Perquè ningú més pugui fer servir
              l&apos;app, cal crear la variable <code>APP_PASSWORD</code> a Vercel (Settings → Environment
              Variables) i tornar a publicar.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
