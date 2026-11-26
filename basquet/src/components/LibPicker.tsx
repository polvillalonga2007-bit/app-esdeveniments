"use client";

import { useMemo, useState } from "react";
import { useTeam } from "@/lib/store";
import { LIB_LABEL } from "@/lib/library";
import { areaLabel } from "@/lib/analysis";
import { inputClass } from "./ui";

export function LibPicker({ onPick, onClose }: { onPick: (id: string) => void; onClose: () => void }) {
  const { library } = useTeam();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return library.filter((e) => !s || e.title.toLowerCase().includes(s) || e.areas.some((a) => areaLabel(a).toLowerCase().includes(s)));
  }, [library, q]);
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div className="mx-auto flex max-h-[85dvh] w-full max-w-xl flex-col rounded-t-3xl bg-ground p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">Afegir de la biblioteca</h2>
          <button onClick={onClose} className="text-sm font-semibold text-muted">Tancar</button>
        </div>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca: tir, defensa, banya…" className={inputClass} />
        <div className="mt-3 flex flex-col gap-2 overflow-y-auto pb-6">
          {list.map((e) => (
            <button key={e.id} type="button" onClick={() => onPick(e.id)} className="rounded-2xl border border-line bg-white p-3 text-left">
              <span className="text-xs font-semibold uppercase text-muted">{LIB_LABEL[e.type]}{e.minutes ? ` · ${e.minutes} min` : ""}{e.own ? " · meu" : ""}</span>
              <span className="block font-semibold">{e.title}</span>
              <span className="block text-xs text-muted">{e.areas.map(areaLabel).join(" · ")}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
