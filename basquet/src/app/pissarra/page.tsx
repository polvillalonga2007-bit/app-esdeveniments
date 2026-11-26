"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Board } from "@/components/Board";
import { DefenseLab } from "@/components/DefenseLab";
import { Chips, ErrorBox, PageHead, SectionTitle, inputClass, primaryButton } from "@/components/ui";
import { useStore } from "@/lib/store";
import { errorText } from "@/lib/supabase";
import type { Diagram, LibEntry, LibKind } from "@/lib/types";

const DRAFT = "clutch:pissarra";

export default function Pissarra() {
  const router = useRouter();
  const { save } = useStore();
  const [d, setD] = useState<Diagram>({ steps: [] });
  const [title, setTitle] = useState("");
  const [type, setType] = useState<LibKind>("jugada");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(DRAFT);
      if (s) setD(JSON.parse(s));
    } catch {}
  }, []);
  const change = (x: Diagram) => {
    setD(x);
    try {
      localStorage.setItem(DRAFT, JSON.stringify(x));
    } catch {}
  };

  const attackers = d.steps[0]?.tokens.filter((t) => t.t === "o").length ?? 0;
  const hasDrawing = d.steps.some((s) => s.tokens.length);

  async function keep() {
    setError("");
    if (!title.trim()) return setError("Posa-li un nom per guardar-la.");
    setBusy(true);
    try {
      const data: Omit<LibEntry, "id" | "own"> = { type, title: title.trim(), areas: [], summary: "", steps: d.steps.map((s) => s.note ?? "").filter(Boolean), keys: [], diagram: d };
      const r = await save("drill", data);
      try {
        localStorage.removeItem(DRAFT);
      } catch {}
      router.push(`/biblioteca/${r.id}`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="Pissarra" sub="Dibuixa una jugada pas a pas. Es guarda sola en aquest mòbil fins que la desis." />
      <Board value={d} onChange={change} />
      {attackers >= 3 && (
        <>
          <SectionTitle>Contra defenses</SectionTitle>
          <DefenseLab diagram={d} />
        </>
      )}
      {hasDrawing && (
        <>
          <SectionTitle>Guardar a la biblioteca</SectionTitle>
          <Chips
            value={type}
            onChange={setType}
            options={[
              { value: "jugada", label: "Jugada" },
              { value: "sistema", label: "Sistema" },
              { value: "exercici", label: "Exercici" },
            ]}
          />
          <input className={`${inputClass} mt-3`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nom, per exemple: Banya per a la 7" />
          <div className="mt-3">
            <ErrorBox>{error}</ErrorBox>
          </div>
          <button type="button" className={`${primaryButton} mt-3`} disabled={busy} onClick={keep}>
            {busy ? "Guardant…" : "Guardar"}
          </button>
        </>
      )}
    </>
  );
}
