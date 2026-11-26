"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ErrorBox, Field, Loading, PageHead, SectionTitle, inputClass, primaryButton, textareaClass } from "@/components/ui";
import { Board } from "@/components/Board";
import { useStore, useTeam } from "@/lib/store";
import { errorText } from "@/lib/supabase";
import { AREAS, type LibEntry, type LibKind } from "@/lib/types";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Editor />
    </Suspense>
  );
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Editor() {
  const q = useSearchParams();
  const router = useRouter();
  const { save } = useStore();
  const { library } = useTeam();
  const existing = library.find((e) => e.id === q.get("id") && e.own);
  const source = existing ?? library.find((e) => e.id === q.get("de"));
  const [e, setE] = useState<LibEntry>(() =>
    source
      ? { ...source, title: existing ? source.title : `${source.title} (meva)`, diagram: source.diagram ?? { steps: [] } }
      : { id: "", type: "jugada", title: "", areas: [], summary: "", diagram: { steps: [] } },
  );
  const [stepsText, setStepsText] = useState((source?.steps ?? []).join("\n"));
  const [keysText, setKeysText] = useState((source?.keys ?? []).join("\n"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setError("");
    try {
      const diagram = e.diagram && e.diagram.steps.some((s) => s.tokens.length) ? e.diagram : undefined;
      const data: Omit<LibEntry, "id" | "own"> = {
        type: e.type,
        title: e.title.trim(),
        areas: e.areas,
        summary: e.summary.trim(),
        minutes: e.minutes,
        players: e.players,
        material: e.material,
        steps: lines(stepsText),
        keys: lines(keysText),
        variants: e.variants,
        diagram,
      };
      const r = await save("drill", data, existing?.id);
      router.replace(`/biblioteca/${r.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title={existing ? "Editar" : "Nova a la biblioteca"} back={existing ? `/biblioteca/${existing.id}` : "/biblioteca"} />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2">
          {(["exercici", "sistema", "jugada"] as LibKind[]).map((t) => (
            <button key={t} type="button" onClick={() => setE({ ...e, type: t })} className={`h-11 rounded-xl text-sm font-semibold capitalize ${e.type === t ? "bg-ink text-white" : "border border-line bg-white"}`}>
              {t}
            </button>
          ))}
        </div>
        <Field label="Nom">
          <input required value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} className={inputClass} placeholder="Ex.: Banya per a la 7" />
        </Field>
        <Field label="Què treballa">
          <div className="flex flex-wrap gap-1.5">
            {AREAS.map((a) => {
              const on = e.areas.includes(a.key);
              return (
                <button key={a.key} type="button" onClick={() => setE({ ...e, areas: on ? e.areas.filter((x) => x !== a.key) : [...e.areas, a.key] })} className={`h-9 rounded-full px-3 text-sm font-semibold ${on ? "bg-brand text-white" : "border border-line bg-white"}`}>
                  {a.label}
                </button>
              );
            })}
          </div>
        </Field>
        <SectionTitle>Pissarra</SectionTitle>
        <Board value={e.diagram ?? { steps: [] }} onChange={(d) => setE({ ...e, diagram: d })} />
        <Field label="Descripció curta">
          <textarea value={e.summary} onChange={(x) => setE({ ...e, summary: x.target.value })} className={textareaClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minuts">
            <input inputMode="numeric" value={e.minutes ?? ""} onChange={(x) => setE({ ...e, minutes: Number(x.target.value) || undefined })} className={inputClass} />
          </Field>
          <Field label="Jugadores">
            <input value={e.players ?? ""} onChange={(x) => setE({ ...e, players: x.target.value })} className={inputClass} placeholder="5, parelles…" />
          </Field>
        </div>
        <Field label="Com es fa" hint="Un pas per línia.">
          <textarea value={stepsText} onChange={(x) => setStepsText(x.target.value)} className={textareaClass} />
        </Field>
        <Field label="Punts clau" hint="Un per línia.">
          <textarea value={keysText} onChange={(x) => setKeysText(x.target.value)} className={textareaClass} />
        </Field>
        <ErrorBox>{error}</ErrorBox>
        <button disabled={busy} className={primaryButton}>{busy ? "Desant…" : "Desar"}</button>
      </form>
    </>
  );
}
