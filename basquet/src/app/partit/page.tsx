"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ErrorBox, Field, Loading, PageHead, SectionTitle, dangerLink, inputClass, primaryButton, textareaClass } from "@/components/ui";
import { useStore, useTeam } from "@/lib/store";
import { errorText } from "@/lib/supabase";
import { today } from "@/lib/analysis";
import type { Match, StatLine } from "@/lib/types";

const COLS: { k: keyof StatLine; label: string }[] = [
  { k: "min", label: "Min" },
  { k: "pts", label: "Pts" },
  { k: "reb", label: "Reb" },
  { k: "ast", label: "Ast" },
  { k: "rob", label: "Rob" },
  { k: "per", label: "Pèr" },
  { k: "fal", label: "Falt" },
];

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Partit />
    </Suspense>
  );
}

function Partit() {
  const q = useSearchParams();
  const router = useRouter();
  const { save, remove } = useStore();
  const { matches, players } = useTeam();
  const existing = matches.find((m) => m.id === q.get("id"));
  const [m, setM] = useState<Match>(existing?.data ?? { date: today(), rival: "", home: true, stats: {} });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const roster = players.filter((p) => p.data.status !== "lesionada" || m.stats[p.id]);

  const num = (v: string) => (v === "" ? undefined : Math.max(0, Number(v)));
  const setStat = (pid: string, k: keyof StatLine, v: string) =>
    setM((x) => ({ ...x, stats: { ...x.stats, [pid]: { ...x.stats[pid], [k]: num(v) } } }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await save<Match>("match", { ...m, rival: m.rival.trim() }, existing?.id);
      router.push("/partits");
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const sumPts = Object.values(m.stats).reduce((s, l) => s + (l?.pts ?? 0), 0);

  return (
    <>
      <PageHead title={existing ? `${m.home ? "vs" : "a"} ${existing.data.rival}` : "Nou partit"} back="/partits" />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Rival">
          <input required value={m.rival} onChange={(e) => setM({ ...m, rival: e.target.value })} className={inputClass} placeholder="CB Exemple" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            <input type="date" required value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} className={inputClass} />
          </Field>
          <Field label="On">
            <div className="grid h-12 grid-cols-2 gap-1 rounded-xl bg-black/[0.05] p-1">
              {[true, false].map((h) => (
                <button key={String(h)} type="button" onClick={() => setM({ ...m, home: h })} className={`rounded-lg text-sm font-semibold ${m.home === h ? "bg-white shadow-sm" : "text-muted"}`}>
                  {h ? "Casa" : "Fora"}
                </button>
              ))}
            </div>
          </Field>
        </div>
        <Field label="Competició (opcional)">
          <input value={m.competition ?? ""} onChange={(e) => setM({ ...m, competition: e.target.value })} className={inputClass} placeholder="Lliga, Copa, amistós…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Punts nostres">
            <input inputMode="numeric" value={m.us ?? ""} onChange={(e) => setM({ ...m, us: num(e.target.value) })} className={`${inputClass} text-center font-display text-2xl font-bold`} />
          </Field>
          <Field label="Punts rival">
            <input inputMode="numeric" value={m.them ?? ""} onChange={(e) => setM({ ...m, them: num(e.target.value) })} className={`${inputClass} text-center font-display text-2xl font-bold`} />
          </Field>
        </div>

        <SectionTitle>Estadístiques per jugadora</SectionTitle>
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full min-w-[520px] border-separate border-spacing-y-1 text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th className="text-left font-semibold">Jugadora</th>
                {COLS.map((c) => <th key={c.k} className="w-12 font-semibold">{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {roster.map((p) => (
                <tr key={p.id}>
                  <td className="max-w-28 truncate pr-2 font-medium">
                    {p.data.number ? <span className="text-muted">{p.data.number} </span> : null}{p.data.name}
                  </td>
                  {COLS.map((c) => (
                    <td key={c.k}>
                      <input
                        inputMode="numeric"
                        aria-label={`${c.label} ${p.data.name}`}
                        value={m.stats[p.id]?.[c.k] ?? ""}
                        onChange={(e) => setStat(p.id, c.k, e.target.value)}
                        className="h-10 w-12 rounded-lg border border-line bg-white text-center outline-none focus:border-brand"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {m.us != null && sumPts > 0 && sumPts !== m.us && (
          <p className="text-xs text-amber-700">Els punts de les jugadores sumen {sumPts} i el marcador diu {m.us}.</p>
        )}
        <Field label="Notes del partit">
          <textarea value={m.notes ?? ""} onChange={(e) => setM({ ...m, notes: e.target.value })} className={textareaClass} placeholder="Què ha funcionat, què no, ajustos per al proper" />
        </Field>
        <ErrorBox>{error}</ErrorBox>
        <button disabled={busy} className={primaryButton}>{busy ? "Desant…" : "Desar partit"}</button>
        {existing && (
          <button
            type="button"
            className={dangerLink}
            onClick={async () => {
              if (!confirm("Esborrar aquest partit?")) return;
              await remove(existing.id);
              router.replace("/partits");
            }}
          >
            Esborrar partit
          </button>
        )}
      </form>
    </>
  );
}
