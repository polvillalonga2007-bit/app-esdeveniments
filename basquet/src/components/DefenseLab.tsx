"use client";

import { useMemo, useState } from "react";
import type { Diagram } from "@/lib/types";
import { DEFENSES, simulate, type DefKind } from "@/lib/defense";
import { DiagramPlayer } from "./DiagramPlayer";
import { Chips } from "./ui";

const TONE = {
  ok: { icon: "✓", cls: "text-ok" },
  risc: { icon: "!", cls: "text-amber-600" },
  sol: { icon: "→", cls: "text-brand" },
  info: { icon: "i", cls: "text-muted" },
};

export function DefenseLab({ diagram }: { diagram: Diagram }) {
  const [kind, setKind] = useState<DefKind>("home");
  const r = useMemo(() => simulate(diagram, kind), [diagram, kind]);
  const def = DEFENSES.find((d) => d.k === kind)!;
  return (
    <div>
      <Chips<DefKind> value={kind} onChange={setKind} options={DEFENSES.map((d) => ({ value: d.k, label: d.label }))} />
      <p className="mb-3 mt-2 text-sm text-muted">{def.desc} El cercle verd marca l&apos;atacant més lliure a cada pas.</p>
      <DiagramPlayer key={kind} diagram={{ steps: r.frames }} />
      {r.events.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1.5 rounded-2xl bg-white p-3 text-sm">
          {r.events.map((e, i) => <li key={i}>• {e}</li>)}
        </ul>
      )}
      <ul className="mt-3 flex flex-col gap-2">
        {r.notes.map((n, i) => (
          <li key={i} className="flex gap-2.5 text-[15px]">
            <span className={`w-4 shrink-0 text-center font-bold ${TONE[n.tone].cls}`}>{TONE[n.tone].icon}</span>
            <span>{n.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">És una simulació simplificada per pensar la jugada; a la pista, cada defensa reacciona diferent.</p>
    </div>
  );
}
