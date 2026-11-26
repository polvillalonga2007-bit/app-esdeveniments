"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { errorText } from "@/lib/supabase";
import { POSITIONS, type Item, type Player } from "@/lib/types";
import { ErrorBox, Field, inputClass, primaryButton, textareaClass } from "./ui";

export function PlayerForm({ item, onDone }: { item?: Item<Player>; onDone?: () => void }) {
  const router = useRouter();
  const { save } = useStore();
  const [p, setP] = useState<Player>(item?.data ?? { name: "", status: "activa" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Player, v: string) => setP((x) => ({ ...x, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await save<Player>("player", { ...p, name: p.name.trim() }, item?.id);
      if (onDone) onDone();
      else router.replace(`/plantilla/${r.id}`);
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Nom">
        <input required value={p.name} onChange={(e) => set("name", e.target.value)} className={inputClass} placeholder="Nom i cognom (o com li dius)" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Dorsal">
          <input inputMode="numeric" value={p.number ?? ""} onChange={(e) => set("number", e.target.value)} className={inputClass} />
        </Field>
        <Field label="Any de naixement">
          <input inputMode="numeric" value={p.birthYear ?? ""} onChange={(e) => set("birthYear", e.target.value)} className={inputClass} placeholder="2011" />
        </Field>
      </div>
      <Field label="Posició">
        <select value={p.position ?? ""} onChange={(e) => set("position", e.target.value)} className={inputClass}>
          <option value="">—</option>
          {POSITIONS.map((x) => <option key={x}>{x}</option>)}
        </select>
      </Field>
      <Field label="Estat">
        <div className="grid grid-cols-3 gap-2">
          {(["activa", "lesionada", "doblant"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => set("status", s)}
              className={`h-11 rounded-xl text-sm font-semibold ${p.status === s ? "bg-ink text-white" : "border border-line bg-white"}`}
            >
              {s === "activa" ? "Activa" : s === "lesionada" ? "Lesionada" : "Ve a doblar"}
            </button>
          ))}
        </div>
      </Field>
      {p.status === "lesionada" && (
        <div className="flex flex-col gap-3 rounded-2xl bg-bad-soft/50 p-3">
          <Field label="Lesió">
            <input value={p.injury ?? ""} onChange={(e) => set("injury", e.target.value)} className={inputClass} placeholder="Esquinç turmell dret" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Des de">
              <input type="date" value={p.injurySince ?? ""} onChange={(e) => set("injurySince", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Tornada prevista">
              <input type="date" value={p.returnDate ?? ""} onChange={(e) => set("returnDate", e.target.value)} className={inputClass} />
            </Field>
          </div>
        </div>
      )}
      <Field label="Notes" hint="Ho veus només tu.">
        <textarea value={p.notes ?? ""} onChange={(e) => set("notes", e.target.value)} className={textareaClass} />
      </Field>
      <ErrorBox>{error}</ErrorBox>
      <button disabled={busy} className={primaryButton}>{busy ? "Desant…" : "Desar"}</button>
    </form>
  );
}
