"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ErrorBox, Field, Loading, PageHead, SectionTitle, dangerLink, inputClass, primaryButton, secondaryButton, textareaClass } from "@/components/ui";
import { LibPicker } from "@/components/LibPicker";
import { useStore, useTeam } from "@/lib/store";
import { errorText } from "@/lib/supabase";
import { areaLabel, proposeTraining, teamAreas, today } from "@/lib/analysis";
import { LIB_LABEL } from "@/lib/library";
import type { Attendance, Training } from "@/lib/types";

const ATT: { v: Attendance; label: string; cls: string }[] = [
  { v: "present", label: "Sí", cls: "bg-ok text-white" },
  { v: "absent", label: "No", cls: "bg-bad text-white" },
  { v: "justificada", label: "Just.", cls: "bg-amber-500 text-white" },
  { v: "lesionada", label: "Les.", cls: "bg-slate-500 text-white" },
];

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Entrenament />
    </Suspense>
  );
}

function Entrenament() {
  const q = useSearchParams();
  const router = useRouter();
  const { save, remove } = useStore();
  const { trainings, library, players, reports } = useTeam();
  const existing = trainings.find((t) => t.id === q.get("id"));
  const weak = teamAreas(players, reports)
    .filter((a) => a.avg != null)
    .sort((a, b) => a.avg! - b.avg!)
    .slice(0, 2);
  const [t, setT] = useState<Training>(() => {
    if (existing) return existing.data;
    const base: Training = { date: today(), blocks: [], attendance: {} };
    if (q.get("proposta")) {
      base.blocks = proposeTraining(library, weak.map((w) => w.key));
      base.goal = weak.length ? `Millorar ${weak.map((w) => areaLabel(w.key).toLowerCase()).join(" i ")}` : "Sessió completa";
    }
    return base;
  });
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = t.blocks.reduce((s, b) => s + (b.minutes || 0), 0);
  const roster = players.filter((p) => p.data.status !== "lesionada" || t.attendance[p.id]);
  const injured = players.filter((p) => p.data.status === "lesionada" && !t.attendance[p.id]);

  const move = (i: number, d: number) => {
    const b = t.blocks.slice();
    const j = i + d;
    if (j < 0 || j >= b.length) return;
    [b[i], b[j]] = [b[j], b[i]];
    setT({ ...t, blocks: b });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save<Training>("training", t, existing?.id);
      router.push("/entrenaments");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title={existing ? "Sessió" : "Nova sessió"} back="/entrenaments" sub={`${total} minuts`} />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            <input type="date" required value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Hora">
            <input type="time" value={t.time ?? ""} onChange={(e) => setT({ ...t, time: e.target.value })} className={inputClass} />
          </Field>
        </div>
        <Field label="Objectiu de la sessió">
          <input value={t.goal ?? ""} onChange={(e) => setT({ ...t, goal: e.target.value })} className={inputClass} placeholder="Ex.: defensa d'ajudes i contraatac" />
        </Field>

        <SectionTitle
          action={
            !existing && t.blocks.length === 0 ? (
              <button type="button" onClick={() => setT({ ...t, blocks: proposeTraining(library, weak.map((w) => w.key)) })} className="text-sm font-semibold text-brand">
                Proposa&apos;m una sessió
              </button>
            ) : null
          }
        >
          Pla
        </SectionTitle>
        {weak.length > 0 && q.get("proposta") && (
          <p className="-mt-2 text-xs text-muted">Proposta feta segons els informes: l&apos;equip està més fluix en {weak.map((w) => areaLabel(w.key).toLowerCase()).join(" i ")}.</p>
        )}
        <div className="flex flex-col gap-2">
          {t.blocks.map((b, i) => {
            const e = library.find((x) => x.id === b.ref);
            return (
              <div key={i} className="rounded-2xl border border-line bg-white p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-semibold uppercase text-muted">{e ? LIB_LABEL[e.type] : "?"}</span>
                    {e ? (
                      <Link href={`/biblioteca/${e.id}`} className="block font-semibold underline-offset-2 hover:underline">{e.title}</Link>
                    ) : (
                      <span className="block font-semibold text-muted">(esborrat)</span>
                    )}
                  </div>
                  <input
                    inputMode="numeric"
                    aria-label="Minuts"
                    value={b.minutes || ""}
                    onChange={(ev) => setT({ ...t, blocks: t.blocks.map((x, j) => (j === i ? { ...x, minutes: Number(ev.target.value) || 0 } : x)) })}
                    className="h-10 w-14 rounded-lg border border-line text-center"
                  />
                  <span className="pt-2.5 text-xs text-muted">min</span>
                </div>
                <input
                  value={b.note ?? ""}
                  onChange={(ev) => setT({ ...t, blocks: t.blocks.map((x, j) => (j === i ? { ...x, note: ev.target.value } : x)) })}
                  placeholder="Nota (opcional)"
                  className="mt-2 h-9 w-full rounded-lg bg-black/[0.03] px-2.5 text-sm outline-none"
                />
                <div className="mt-2 flex gap-4 text-xs font-semibold text-muted">
                  <button type="button" onClick={() => move(i, -1)}>↑ Pujar</button>
                  <button type="button" onClick={() => move(i, 1)}>↓ Baixar</button>
                  <button type="button" className="ml-auto text-bad" onClick={() => setT({ ...t, blocks: t.blocks.filter((_, j) => j !== i) })}>Treure</button>
                </div>
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => setPicker(true)} className={secondaryButton}>+ Afegir exercici, sistema o jugada</button>

        <SectionTitle
          action={
            <button
              type="button"
              className="text-sm font-semibold text-brand"
              onClick={() => setT({ ...t, attendance: Object.fromEntries([...roster.map((p) => [p.id, "present"]), ...Object.entries(t.attendance).filter(([k]) => !roster.some((p) => p.id === k))]) })}
            >
              Totes presents
            </button>
          }
        >
          Llista
        </SectionTitle>
        <div className="flex flex-col gap-1.5">
          {roster.map((p) => (
            <div key={p.id} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.data.name}{p.data.status === "doblant" && <span className="text-xs text-muted"> · dobla</span>}</span>
              {ATT.map((a) => (
                <button
                  key={a.v}
                  type="button"
                  onClick={() => {
                    const att = { ...t.attendance };
                    if (att[p.id] === a.v) delete att[p.id];
                    else att[p.id] = a.v;
                    setT({ ...t, attendance: att });
                  }}
                  className={`h-8 min-w-10 rounded-lg px-1.5 text-xs font-bold ${t.attendance[p.id] === a.v ? a.cls : "bg-black/[0.05] text-muted"}`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          ))}
          {injured.length > 0 && <p className="text-xs text-muted">Lesionades (no compten): {injured.map((p) => p.data.name).join(", ")}</p>}
        </div>

        <Field label="Com ha anat?">
          <textarea value={t.notes ?? ""} onChange={(e) => setT({ ...t, notes: e.target.value })} className={textareaClass} placeholder="Notes després de l'entrenament" />
        </Field>
        <ErrorBox>{error}</ErrorBox>
        <button disabled={busy} className={primaryButton}>{busy ? "Desant…" : "Desar sessió"}</button>
        {existing && (
          <button
            type="button"
            className={dangerLink}
            onClick={async () => {
              if (!confirm("Esborrar aquesta sessió?")) return;
              await remove(existing.id);
              router.replace("/entrenaments");
            }}
          >
            Esborrar sessió
          </button>
        )}
      </form>
      {picker && (
        <LibPicker
          onClose={() => setPicker(false)}
          onPick={(id) => {
            const e = library.find((x) => x.id === id);
            setT({ ...t, blocks: [...t.blocks, { ref: id, minutes: e?.minutes ?? 10 }] });
            setPicker(false);
          }}
        />
      )}
    </>
  );
}
