"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, Chips, Empty, PageHead, smallButton, inputClass } from "@/components/ui";
import { Court } from "@/components/Court";
import { useTeam } from "@/lib/store";
import { LIB_LABEL } from "@/lib/library";
import { areaLabel } from "@/lib/analysis";
import { AREAS } from "@/lib/types";

type F = "tot" | "exercici" | "sistema" | "jugada" | "meves";

export default function Biblioteca() {
  const { library } = useTeam();
  const [f, setF] = useState<F>("tot");
  const [area, setArea] = useState<string>("");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return library.filter(
      (e) =>
        (f === "tot" || (f === "meves" ? e.own : e.type === f)) &&
        (!area || e.areas.includes(area as never)) &&
        (!s || e.title.toLowerCase().includes(s) || e.summary.toLowerCase().includes(s)),
    );
  }, [library, f, area, q]);

  return (
    <>
      <PageHead title="Biblioteca" sub={`${library.length} exercicis, sistemes i jugades`} action={<span className="flex gap-2"><Link href="/pissarra" className={smallButton}>Pissarra</Link><Link href="/biblioteca/editar" className={smallButton}>+ Nova</Link></span>} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca…" className={`${inputClass} mb-3`} />
      <Chips<F>
        value={f}
        onChange={setF}
        options={[
          { value: "tot", label: "Tot" },
          { value: "exercici", label: "Exercicis" },
          { value: "sistema", label: "Sistemes" },
          { value: "jugada", label: "Jugades" },
          { value: "meves", label: "Les meves" },
        ]}
      />
      <div className="mt-2">
        <Chips<string> value={area} onChange={(v) => setArea(v === area ? "" : v)} options={[{ value: "", label: "Totes les àrees" }, ...AREAS.map((a) => ({ value: a.key, label: a.label }))]} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {list.map((e) => (
          <Card key={e.id} href={`/biblioteca/${e.id}`} className="flex gap-3 !p-3">
            {e.diagram?.steps[0] ? (
              <div className="w-20 shrink-0"><Court step={e.diagram.steps[0]} className="pointer-events-none !rounded-lg" /></div>
            ) : (
              <div className="flex w-20 shrink-0 items-center justify-center rounded-lg bg-black/[0.04] font-display text-2xl font-bold text-muted">{e.minutes ? `${e.minutes}'` : "·"}</div>
            )}
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">{LIB_LABEL[e.type]}{e.own ? " · meva" : ""}</span>
              <span className="block font-semibold leading-snug">{e.title}</span>
              <span className="block truncate text-xs text-muted">{e.areas.map(areaLabel).join(" · ")}</span>
            </div>
          </Card>
        ))}
      </div>
      {list.length === 0 && <Empty>No hi ha res amb aquest filtre.</Empty>}
      <p className="mt-6 text-center text-xs text-muted">Vols exercicis nous? Demana&apos;ls a Claude i els afegeix a la biblioteca.</p>
    </>
  );
}
