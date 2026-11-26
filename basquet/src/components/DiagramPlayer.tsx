"use client";

import { useEffect, useState } from "react";
import type { Diagram } from "@/lib/types";
import { Court } from "./Court";

export function DiagramPlayer({ diagram }: { diagram: Diagram }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const n = diagram.steps.length;

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (i < n - 1) setI(i + 1);
      else setPlaying(false);
    }, 1600);
    return () => clearTimeout(t);
  }, [playing, i, n]);

  if (!n) return null;
  const step = diagram.steps[Math.min(i, n - 1)];
  return (
    <div>
      <Court step={step} />
      {(n > 1 || step.note) && (
        <div className="mt-2 flex items-center gap-2">
          {n > 1 && (
            <button
              type="button"
              onClick={() => setI(Math.max(0, i - 1))}
              disabled={i === 0}
              className="h-10 w-10 shrink-0 rounded-full border border-line bg-white text-lg disabled:opacity-40"
              aria-label="Pas anterior"
            >
              ‹
            </button>
          )}
          <div className="min-w-0 flex-1 text-center text-sm">
            {n > 1 && <span className="font-semibold">Pas {i + 1}/{n}</span>}
            {step.note && <span className="text-muted">{n > 1 ? " · " : ""}{step.note}</span>}
          </div>
          {n > 1 && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (i === n - 1) setI(0);
                  setPlaying(!playing);
                }}
                className="h-10 shrink-0 rounded-full bg-ink px-4 text-sm font-semibold text-white"
              >
                {playing ? "Pausa" : i === n - 1 ? "Repetir" : "▶ Veure"}
              </button>
              <button
                type="button"
                onClick={() => setI(Math.min(n - 1, i + 1))}
                disabled={i === n - 1}
                className="h-10 w-10 shrink-0 rounded-full border border-line bg-white text-lg disabled:opacity-40"
                aria-label="Pas següent"
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
