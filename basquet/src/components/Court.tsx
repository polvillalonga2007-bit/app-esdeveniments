"use client";

import type { Arrow, Step, Token } from "@/lib/types";

const LINE = "#9a6b3f";

export function CourtLines() {
  // Mitja pista FIBA en decímetres: 150 d'ample, 140 de llarg, cistella a (75, 15.75).
  return (
    <g fill="none" stroke={LINE} strokeWidth={0.7}>
      <rect x={0} y={0} width={150} height={140} />
      <rect x={50.5} y={0} width={49} height={58} fill="#e9c79a" fillOpacity={0.55} />
      <circle cx={75} cy={58} r={18} />
      <path d="M 9 0 L 9 29.9 A 67.5 67.5 0 0 0 141 29.9 L 141 0" />
      <path d="M 62.5 15.75 A 12.5 12.5 0 0 0 87.5 15.75" />
      <line x1={66} y1={12} x2={84} y2={12} strokeWidth={1.4} stroke="#5b4636" />
      <circle cx={75} cy={15.75} r={2.3} stroke="#e8590c" strokeWidth={0.9} />
      <path d="M 57 140 A 18 18 0 0 1 93 140" />
    </g>
  );
}

function head(x1: number, y1: number, x2: number, y2: number, color: string) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const s = 3.6;
  const a1 = ang + Math.PI - 0.45;
  const a2 = ang + Math.PI + 0.45;
  return (
    <path
      d={`M ${x2 + s * Math.cos(a1)} ${y2 + s * Math.sin(a1)} L ${x2} ${y2} L ${x2 + s * Math.cos(a2)} ${y2 + s * Math.sin(a2)}`}
      fill="none"
      stroke={color}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function shorten(a: Arrow, start: number, end: number) {
  const dx = a.x2 - a.x1;
  const dy = a.y2 - a.y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return { x1: a.x1 + ux * start, y1: a.y1 + uy * start, x2: a.x2 - ux * end, y2: a.y2 - uy * end, len, ux, uy };
}

export function ArrowShape({ a }: { a: Arrow }) {
  const color = a.type === "pass" ? "#1d4ed8" : a.type === "shot" ? "#e8590c" : a.type === "handoff" ? "#7c3aed" : "#111827";
  const s = shorten(a, 4.5, a.to || a.type === "shot" ? 4.5 : 0.5);
  if (s.len < 6) return null;
  if (a.type === "dribble" || a.type === "handoff") {
    // zig-zag
    const n = Math.max(3, Math.floor((s.len - 8) / 3.2));
    const px = -s.uy;
    const py = s.ux;
    let d = `M ${s.x1} ${s.y1}`;
    const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1) - 4;
    for (let i = 1; i <= n; i++) {
      const t = (i / (n + 1)) * L;
      const off = i % 2 ? 1.8 : -1.8;
      d += ` L ${s.x1 + s.ux * t + px * off} ${s.y1 + s.uy * t + py * off}`;
    }
    d += ` L ${s.x2} ${s.y2}`;
    if (a.type === "handoff") {
      // mà a mà: bot fins a la companya i doble ratlla perpendicular al final
      const qx = -s.uy * 3.2;
      const qy = s.ux * 3.2;
      const b1 = { x: s.x2 - s.ux * 0.6, y: s.y2 - s.uy * 0.6 };
      const b2 = { x: s.x2 - s.ux * 2.4, y: s.y2 - s.uy * 2.4 };
      return (
        <g stroke={color} strokeWidth={1.1} fill="none" strokeLinecap="round">
          <path d={d} strokeLinejoin="round" />
          <line x1={b1.x - qx} y1={b1.y - qy} x2={b1.x + qx} y2={b1.y + qy} strokeWidth={1.4} />
          <line x1={b2.x - qx} y1={b2.y - qy} x2={b2.x + qx} y2={b2.y + qy} strokeWidth={1.4} />
        </g>
      );
    }
    return (
      <g>
        <path d={d} fill="none" stroke={color} strokeWidth={1.1} strokeLinejoin="round" />
        {head(s.x1, s.y1, s.x2, s.y2, color)}
      </g>
    );
  }
  if (a.type === "screen") {
    const px = -s.uy * 3.5;
    const py = s.ux * 3.5;
    return (
      <g stroke={color} strokeWidth={1.2} strokeLinecap="round">
        <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
        <line x1={s.x2 - px} y1={s.y2 - py} x2={s.x2 + px} y2={s.y2 + py} strokeWidth={1.6} />
      </g>
    );
  }
  return (
    <g>
      <line
        x1={s.x1}
        y1={s.y1}
        x2={s.x2}
        y2={s.y2}
        stroke={color}
        strokeWidth={1.1}
        strokeDasharray={a.type === "pass" ? "2.6 1.8" : a.type === "shot" ? "0.8 1.6" : undefined}
        strokeLinecap="round"
      />
      {head(s.x1, s.y1, s.x2, s.y2, color)}
    </g>
  );
}

export function TokenShape({ t, hasBall, selected, open }: { t: Token; hasBall?: boolean; selected?: boolean; open?: boolean }) {
  return (
    <g style={{ transform: `translate(${t.x}px, ${t.y}px)`, transition: "transform 650ms cubic-bezier(.4,0,.2,1)" }}>
      {selected && <circle r={7} fill="none" stroke="#f59e0b" strokeWidth={1.2} />}
      {open && <circle r={8} fill="#16a34a" fillOpacity={0.18} stroke="#16a34a" strokeWidth={1.3} strokeDasharray="2 1.4" />}
      {t.t === "o" && (
        <>
          <circle r={4.6} fill="#be123c" stroke="#fff" strokeWidth={0.8} />
          <text y={1.9} textAnchor="middle" fontSize={5.4} fontWeight={700} fill="#fff" style={{ userSelect: "none" }}>
            {t.n}
          </text>
        </>
      )}
      {t.t === "x" && (
        <>
          <circle r={4.6} fill="#fff" fillOpacity={0.9} stroke="#1f2937" strokeWidth={0.6} />
          <path d="M -2.6 -2.6 L 2.6 2.6 M 2.6 -2.6 L -2.6 2.6" stroke="#1f2937" strokeWidth={1.1} strokeLinecap="round" />
          {t.n && (
            <text x={4.4} y={-3.2} fontSize={3.6} fontWeight={700} fill="#1f2937" style={{ userSelect: "none" }}>
              {t.n}
            </text>
          )}
        </>
      )}
      {t.t === "c" && <path d="M 0 -3.6 L 3.2 2.6 L -3.2 2.6 Z" fill="#f97316" stroke="#9a3412" strokeWidth={0.5} />}
      {hasBall && <circle cx={4.2} cy={3.6} r={2} fill="#e8590c" stroke="#7c2d12" strokeWidth={0.4} />}
    </g>
  );
}

export function Court({
  step,
  className = "",
  children,
  svgRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  selected,
}: {
  step?: Step;
  className?: string;
  children?: React.ReactNode;
  svgRef?: React.Ref<SVGSVGElement>;
  onPointerDown?: React.PointerEventHandler<SVGSVGElement>;
  onPointerMove?: React.PointerEventHandler<SVGSVGElement>;
  onPointerUp?: React.PointerEventHandler<SVGSVGElement>;
  selected?: string | null;
}) {
  return (
    <svg
      ref={svgRef}
      viewBox="-6 -8 162 152"
      className={`block w-full touch-none select-none rounded-2xl ${className}`}
      style={{ background: "#f3dfc1" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <CourtLines />
      {step?.arrows.map((a, i) => <ArrowShape key={i} a={a} />)}
      {step?.tokens.map((t) => <TokenShape key={t.id} t={t} hasBall={step.ball === t.id} selected={selected === t.id} open={step.hl === t.id} />)}
      {children}
    </svg>
  );
}
