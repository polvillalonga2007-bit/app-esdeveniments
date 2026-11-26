"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, Chips, ErrorBox, Field, PageHead, inputClass, primaryButton, textareaClass } from "@/components/ui";
import { useStore, useTeam } from "@/lib/store";
import { fmtDate } from "@/lib/analysis";
import { fromView, parseResults, sameKey } from "@/lib/import";
import type { Match } from "@/lib/types";

const TEAM_KEY = "clutch:team-name";

function readTeam() {
  try {
    return localStorage.getItem(TEAM_KEY) || "MANRESA CBF 3";
  } catch {
    return "MANRESA CBF 3";
  }
}

export default function Page() {
  return (
    <Suspense>
      <Importar />
    </Suspense>
  );
}

function Importar() {
  const router = useRouter();
  const q = useSearchParams();
  const { save } = useStore();
  const { matches, scouting } = useTeam();
  const [mode, setMode] = useState<"us" | "rival">(q.has("rival") ? "rival" : "us");
  const [team, setTeam] = useState("");
  const [rival, setRival] = useState(q.get("rival") ?? "");
  const [text, setText] = useState("");
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setTeam(readTeam()), []);

  const who = mode === "us" ? team : rival;
  const parsed = useMemo(() => parseResults(text), [text]);
  const rows = useMemo(() => {
    const existing = mode === "us" ? matches : scouting.filter((m) => sameKey(m.data.scoutOf ?? "", rival));
    return parsed.map((g) => {
      const v = who.trim() ? fromView(g, who) : null;
      const dup = v ? existing.find((m) => m.data.date === v.date && sameKey(m.data.rival, v.rival)) : undefined;
      return { g, v, dup };
    });
  }, [parsed, who, mode, matches, scouting, rival]);
  const toSave = rows.filter((r, i) => r.v && !skip.has(i));

  async function submit() {
    setError("");
    if (mode === "us") {
      try {
        localStorage.setItem(TEAM_KEY, team);
      } catch {}
    }
    setBusy(true);
    try {
      for (const r of toSave) {
        const v = r.v!;
        const data: Match = {
          ...(r.dup?.data ?? { stats: {}, competition: "Lliga" }),
          date: v.date,
          rival: v.rival,
          home: v.home,
          us: v.us,
          them: v.them,
          ...(mode === "rival" ? { scoutOf: rival.trim() } : {}),
        };
        await save("match", data, r.dup?.id);
      }
      router.push(mode === "us" ? "/partits" : `/rivals?nom=${encodeURIComponent(rival.trim())}`);
    } catch (e) {
      setError(String((e as Error).message ?? e));
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead title="Importar resultats" back="/partits" sub="Copia els resultats de la web de la federació i enganxa'ls aquí." />
      <Chips
        value={mode}
        onChange={setMode}
        options={[
          { value: "us", label: "Els nostres partits" },
          { value: "rival", label: "Partits d'un rival" },
        ]}
      />
      <div className="mt-4 flex flex-col gap-4">
        {mode === "us" ? (
          <Field label="Nom del nostre equip (o un tros)" hint="Serveix per saber quin dels dos equips de cada línia som nosaltres.">
            <input className={inputClass} value={team} onChange={(e) => setTeam(e.target.value)} />
          </Field>
        ) : (
          <Field label="Rival que vols analitzar" hint="Prou amb un tros del nom, per exemple: OSONA BLANC.">
            <input className={inputClass} value={rival} onChange={(e) => setRival(e.target.value)} placeholder="OSONA BLANC" />
          </Field>
        )}
        <Field label="Resultats" hint="A la web: obre la pàgina de l'equip, selecciona la llista de partits, copia i enganxa. També val escriure'ls: 12/10 EQUIP A 54-31 EQUIP B">
          <textarea className={`${textareaClass} min-h-40 font-mono text-sm`} value={text} onChange={(e) => setText(e.target.value)} placeholder={"04/10/2026  BADAL ANÀLISIS MANRESA CBF 3  58 - 32  CB EXEMPLE\n11/10/2026  CB ALTRE  40 - 61  BADAL ANÀLISIS MANRESA CBF 3"} />
        </Field>
      </div>

      {parsed.length > 0 && (
        <>
          <p className="mb-2 mt-5 text-sm text-muted">
            He trobat {parsed.length} partits. {rows.filter((r) => !r.v).length > 0 && `${rows.filter((r) => !r.v).length} no són de ${who || "l'equip"} i no es guardaran.`}
          </p>
          <div className="flex flex-col gap-2">
            {rows.map((r, i) => (
              <Card key={i} className={`!p-3 ${!r.v ? "opacity-50" : ""}`}>
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 h-5 w-5 accent-[var(--color-brand)]"
                    disabled={!r.v}
                    checked={!!r.v && !skip.has(i)}
                    onChange={(e) => {
                      const s = new Set(skip);
                      if (e.target.checked) s.delete(i);
                      else s.add(i);
                      setSkip(s);
                    }}
                  />
                  <span className="min-w-0 flex-1 text-sm">
                    {r.v ? (
                      <>
                        <span className="block font-semibold">
                          {r.v.home ? "vs" : "a"} {r.v.rival}
                          {r.v.us != null && <span className="font-display text-base"> · {r.v.us}-{r.v.them}</span>}
                        </span>
                        <span className="block text-xs text-muted">
                          {r.v.date ? fmtDate(r.v.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "Sense data"}
                          {r.v.us == null && " · per jugar"}
                          {r.dup && " · ja hi era, s'actualitzarà"}
                        </span>
                      </>
                    ) : (
                      <span className="block text-xs">{r.g.home} {r.g.hs ?? ""}-{r.g.as ?? ""} {r.g.away}</span>
                    )}
                  </span>
                </label>
              </Card>
            ))}
          </div>
        </>
      )}
      <div className="mt-5">
        <ErrorBox>{error}</ErrorBox>
        <button type="button" className={`${primaryButton} mt-3`} disabled={busy || !toSave.length || (mode === "rival" && !rival.trim())} onClick={submit}>
          {busy ? "Guardant…" : `Guardar ${toSave.length || ""} partits`}
        </button>
      </div>
    </>
  );
}
