"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ErrorBox, Field, Loading, PageHead, dangerLink, inputClass, primaryButton, textareaClass } from "@/components/ui";
import { useStore, useTeam } from "@/lib/store";
import { errorText } from "@/lib/supabase";
import { today, latestReport } from "@/lib/analysis";
import { AREAS, type Report } from "@/lib/types";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Informe />
    </Suspense>
  );
}

function Informe() {
  const q = useSearchParams();
  const router = useRouter();
  const { save, remove } = useStore();
  const { players, reports } = useTeam();
  const existing = reports.find((r) => r.id === q.get("id"));
  const playerId = existing?.data.playerId ?? q.get("jugadora") ?? "";
  const prev = !existing && playerId ? latestReport(reports, playerId) : undefined;
  const [r, setR] = useState<Report>(
    existing?.data ?? { playerId, date: today(), scores: prev ? { ...prev.data.scores } : {} },
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const player = players.find((p) => p.id === r.playerId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!r.playerId) return setError("Tria una jugadora.");
    setBusy(true);
    setError("");
    try {
      await save<Report>("report", r, existing?.id);
      router.replace(`/plantilla/${r.playerId}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title={existing ? "Editar informe" : "Nou informe"} back={player ? `/plantilla/${player.id}` : "/plantilla"} sub={player?.data.name} />
      <form onSubmit={submit} className="flex flex-col gap-4">
        {!player && (
          <Field label="Jugadora">
            <select required value={r.playerId} onChange={(e) => setR({ ...r, playerId: e.target.value })} className={inputClass}>
              <option value="">Tria…</option>
              {players.map((p) => <option key={p.id} value={p.id}>{p.data.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Data">
          <input type="date" required value={r.date} onChange={(e) => setR({ ...r, date: e.target.value })} className={inputClass} />
        </Field>
        {prev && <p className="text-xs text-muted">He copiat les notes de l&apos;últim informe: canvia només el que hagi evolucionat.</p>}
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
          <p className="text-xs text-muted">1 = molt a millorar · 3 = correcte per a la categoria · 5 = molt bé</p>
          {AREAS.map((a) => (
            <div key={a.key}>
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">{a.label}</span>
                <span className="text-xs text-muted">{a.hint}</span>
              </div>
              <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setR({ ...r, scores: { ...r.scores, [a.key]: r.scores[a.key] === v ? undefined : v } })}
                    className={`h-10 rounded-lg text-sm font-bold ${r.scores[a.key] === v ? "bg-brand text-white" : r.scores[a.key] && v < r.scores[a.key]! ? "bg-brand-soft text-brand" : "bg-black/[0.04]"}`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Field label="Punts forts">
          <textarea value={r.strengths ?? ""} onChange={(e) => setR({ ...r, strengths: e.target.value })} className={textareaClass} placeholder="Ex.: molt ràpida en transició, bona mà esquerra" />
        </Field>
        <Field label="A millorar">
          <textarea value={r.improve ?? ""} onChange={(e) => setR({ ...r, improve: e.target.value })} className={textareaClass} placeholder="Ex.: es precipita en el tir, poca comunicació en defensa" />
        </Field>
        <Field label="Objectius fins al proper informe">
          <textarea value={r.goals ?? ""} onChange={(e) => setR({ ...r, goals: e.target.value })} className={textareaClass} placeholder="Ex.: 2 sèries de Mikan diàries; bloquejar rebot sempre" />
        </Field>
        <Field label="Altres notes">
          <textarea value={r.notes ?? ""} onChange={(e) => setR({ ...r, notes: e.target.value })} className={textareaClass} />
        </Field>
        <ErrorBox>{error}</ErrorBox>
        <button disabled={busy} className={primaryButton}>{busy ? "Desant…" : "Desar informe"}</button>
        {existing && (
          <button
            type="button"
            className={dangerLink}
            onClick={async () => {
              if (!confirm("Esborrar aquest informe?")) return;
              await remove(existing.id);
              router.replace(`/plantilla/${r.playerId}`);
            }}
          >
            Esborrar informe
          </button>
        )}
      </form>
    </>
  );
}
