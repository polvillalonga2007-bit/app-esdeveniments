"use client";

import { useRef, useState } from "react";
import { advance, nearest } from "@/lib/diagram";
import type { Arrow, ArrowType, Diagram, Step, Token } from "@/lib/types";
import { ArrowShape, Court } from "./Court";

type Tool = "o" | "x" | "c" | "move" | "pass" | "dribble" | "screen" | "handoff" | "shot" | "ball" | "erase";

const TOOLS: { v: Tool; label: string; hint: string }[] = [
  { v: "o", label: "● Atac", hint: "Toca la pista per posar una atacant (1-5). Arrossega-la per moure-la." },
  { v: "x", label: "✕ Defensa", hint: "Toca la pista per posar una defensora." },
  { v: "move", label: "→ Moure", hint: "Arrossega des d'una jugadora fins on ha d'anar." },
  { v: "pass", label: "⇢ Passada", hint: "Arrossega des de qui té la pilota fins a qui la rep." },
  { v: "dribble", label: "〰 Bot", hint: "Arrossega des de qui té la pilota fins on bota." },
  { v: "screen", label: "⊥ Bloqueig", hint: "Arrossega des de la bloquejadora fins on bloqueja." },
  { v: "handoff", label: "‖ Mà a mà", hint: "Arrossega des de qui té la pilota fins a la companya: li dona la pilota en mà i li fa de bloqueig." },
  { v: "shot", label: "◎ Tir", hint: "Toca la jugadora que tira." },
  { v: "ball", label: "🏀 Pilota", hint: "Toca qui té la pilota." },
  { v: "c", label: "▲ Con", hint: "Toca la pista per posar un con." },
  { v: "erase", label: "Esborrar", hint: "Toca una jugadora, un con o una fletxa per treure-la." },
];

const ARROWS: Tool[] = ["move", "pass", "dribble", "screen", "handoff"];

function clampPt(x: number, y: number) {
  return { x: Math.max(-4, Math.min(154, x)), y: Math.max(-6, Math.min(142, y)) };
}

function distToSeg(px: number, py: number, a: Arrow) {
  const dx = a.x2 - a.x1;
  const dy = a.y2 - a.y1;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a.x1) * dx + (py - a.y1) * dy) / l2));
  return Math.hypot(px - (a.x1 + t * dx), py - (a.y1 + t * dy));
}

export function Board({ value, onChange }: { value: Diagram; onChange: (d: Diagram) => void }) {
  const steps = value.steps.length ? value.steps : [{ tokens: [], arrows: [] } as Step];
  const [cur, setCur] = useState(0);
  const [tool, setTool] = useState<Tool>("o");
  const [drag, setDrag] = useState<{ id: string } | null>(null);
  const [draft, setDraft] = useState<Arrow | null>(null);
  const [history, setHistory] = useState<Diagram[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const i = Math.min(cur, steps.length - 1);
  const step = steps[i];

  const commit = (s: Step, keepHistory = true) => {
    if (keepHistory) setHistory((h) => [...h.slice(-30), { steps }]);
    onChange({ steps: steps.map((x, j) => (j === i ? s : x)) });
  };

  const pt = (e: React.PointerEvent) => {
    const el = svg.current!;
    const p = el.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const r = p.matrixTransform(el.getScreenCTM()!.inverse());
    return clampPt(r.x, r.y);
  };

  const nextNumber = (t: "o" | "x") => {
    for (let n = 1; n <= 9; n++) if (!step.tokens.some((k) => k.t === t && k.n === String(n))) return String(n);
    return String(step.tokens.length + 1);
  };

  function down(e: React.PointerEvent<SVGSVGElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = pt(e);
    const hit = nearest(step.tokens, x, y, 7);
    if (tool === "erase") {
      if (hit) {
        commit({ ...step, tokens: step.tokens.filter((t) => t.id !== hit.id), arrows: step.arrows.filter((a) => a.pid !== hit.id && a.to !== hit.id), ball: step.ball === hit.id ? undefined : step.ball });
      } else {
        const idx = step.arrows.findIndex((a) => distToSeg(x, y, a) < 4);
        if (idx >= 0) commit({ ...step, arrows: step.arrows.filter((_, j) => j !== idx) });
      }
      return;
    }
    if (tool === "ball") {
      if (hit && hit.t === "o") commit({ ...step, ball: hit.id });
      return;
    }
    if (tool === "shot") {
      if (hit) commit({ ...step, arrows: [...step.arrows.filter((a) => !(a.pid === hit.id && a.type === "shot")), { type: "shot", x1: hit.x, y1: hit.y, x2: 75, y2: 19, pid: hit.id }] });
      return;
    }
    if (ARROWS.includes(tool)) {
      if (!hit) return;
      setDraft({ type: tool as ArrowType, x1: hit.x, y1: hit.y, x2: x, y2: y, pid: hit.id });
      return;
    }
    // eines de col·locar
    if (hit) {
      setHistory((h) => [...h.slice(-30), { steps }]);
      setDrag({ id: hit.id });
      return;
    }
    const t = tool as "o" | "x" | "c";
    const id = `${t}${Date.now().toString(36)}`;
    const tok: Token = { id, t, n: t === "c" ? "" : nextNumber(t), x, y };
    commit({ ...step, tokens: [...step.tokens, tok], ball: !step.ball && t === "o" && !step.tokens.some((k) => k.t === "o") ? id : step.ball });
  }

  function moveEv(e: React.PointerEvent<SVGSVGElement>) {
    if (!drag && !draft) return;
    const { x, y } = pt(e);
    if (drag) {
      // moure jugadora: també es mouen els orígens de les seves fletxes
      onChange({
        steps: steps.map((s, j) =>
          j === i
            ? {
                ...s,
                tokens: s.tokens.map((t) => (t.id === drag.id ? { ...t, x, y } : t)),
                arrows: s.arrows.map((a) => (a.pid === drag.id ? { ...a, x1: x, y1: y } : a.to === drag.id ? { ...a, x2: x, y2: y } : a)),
              }
            : s,
        ),
      });
    } else if (draft) setDraft({ ...draft, x2: x, y2: y });
  }

  function up(e: React.PointerEvent<SVGSVGElement>) {
    if (drag) setDrag(null);
    if (draft) {
      const { x, y } = pt(e);
      let a: Arrow = { ...draft, x2: x, y2: y };
      if (Math.hypot(a.x2 - a.x1, a.y2 - a.y1) < 6) {
        setDraft(null);
        return;
      }
      if (a.type === "pass" || a.type === "handoff") {
        const target = nearest(step.tokens.filter((t) => t.id !== a.pid && t.t === "o"), x, y, a.type === "handoff" ? 14 : 10);
        if (target) a = { ...a, x2: target.x, y2: target.y, to: target.id };
        else if (a.type === "handoff") {
          setDraft(null);
          return;
        }
      }
      // una jugadora només té un desplaçament per pas (es substitueix); el mà a mà substitueix també la passada
      const others = step.arrows.filter(
        (o) =>
          !(
            o.pid === a.pid &&
            (o.type === a.type ||
              (a.type === "handoff" && o.type !== "shot") ||
              (o.type === "handoff" && a.type !== "shot") ||
              (a.type !== "pass" && o.type !== "pass" && o.type !== "shot"))
          ),
      );
      commit({ ...step, arrows: [...others, a] });
      setDraft(null);
    }
  }

  const addStep = () => {
    setHistory((h) => [...h.slice(-30), { steps }]);
    const nx = advance(step);
    const s: Step = { tokens: nx.tokens, ball: nx.ball, arrows: [] };
    const all = [...steps.slice(0, i + 1), s, ...steps.slice(i + 1)];
    onChange({ steps: all });
    setCur(i + 1);
  };

  const delStep = () => {
    if (steps.length <= 1) {
      commit({ tokens: [], arrows: [] });
      return;
    }
    setHistory((h) => [...h.slice(-30), { steps }]);
    onChange({ steps: steps.filter((_, j) => j !== i) });
    setCur(Math.max(0, i - 1));
  };

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    onChange(last);
    setCur((c) => Math.min(c, last.steps.length - 1));
  };

  return (
    <div>
      <div className="-mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {TOOLS.map((t) => (
          <button
            key={t.v}
            type="button"
            onClick={() => setTool(t.v)}
            className={`h-9 shrink-0 rounded-full px-3 text-sm font-semibold ${tool === t.v ? "bg-ink text-white" : "border border-line bg-white"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mb-2 min-h-8 text-xs leading-4 text-muted">{TOOLS.find((t) => t.v === tool)?.hint}</p>
      <Court step={step} svgRef={svg} onPointerDown={down} onPointerMove={moveEv} onPointerUp={up} selected={drag?.id}>
        {draft && <ArrowShape a={draft} />}
      </Court>
      <div className="mt-2 flex items-center gap-1.5 overflow-x-auto">
        {steps.map((_, j) => (
          <button
            key={j}
            type="button"
            onClick={() => setCur(j)}
            className={`h-9 min-w-9 shrink-0 rounded-full px-3 text-sm font-bold ${j === i ? "bg-brand text-white" : "border border-line bg-white"}`}
          >
            {j + 1}
          </button>
        ))}
        <button type="button" onClick={addStep} className="h-9 shrink-0 rounded-full border border-dashed border-ink/40 px-3 text-sm font-semibold">
          + Pas
        </button>
        <span className="flex-1" />
        <button type="button" onClick={undo} disabled={!history.length} className="h-9 shrink-0 px-2 text-sm font-semibold text-muted disabled:opacity-40">
          Desfer
        </button>
        <button type="button" onClick={delStep} className="h-9 shrink-0 px-2 text-sm font-semibold text-bad">
          {steps.length > 1 ? "Treure pas" : "Netejar"}
        </button>
      </div>
      <input
        value={step.note ?? ""}
        onChange={(e) => commit({ ...step, note: e.target.value }, false)}
        placeholder={`Explicació del pas ${i + 1} (opcional)`}
        className="mt-2 h-10 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-brand"
      />
      <p className="mt-1.5 text-xs text-muted">&quot;+ Pas&quot; crea el pas següent amb les jugadores ja mogudes on acaben les fletxes.</p>
    </div>
  );
}
