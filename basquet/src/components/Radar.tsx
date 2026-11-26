import { AREAS, type Scores } from "@/lib/types";

export function Radar({ current, previous, size = 260 }: { current: Scores; previous?: Scores; size?: number }) {
  const c = 100;
  const R = 70;
  const n = AREAS.length;
  const pt = (i: number, v: number) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const r = (v / 5) * R;
    return [c + r * Math.cos(ang), c + r * Math.sin(ang)];
  };
  const poly = (s: Scores) => AREAS.map((a, i) => pt(i, s[a.key] ?? 0).join(",")).join(" ");
  return (
    <svg viewBox="-22 0 244 200" width={size * 1.22} height={size} className="mx-auto block max-w-full" role="img" aria-label="Valoració per àrees">
      {[1, 2, 3, 4, 5].map((l) => (
        <polygon key={l} points={AREAS.map((_, i) => pt(i, l).join(",")).join(" ")} fill="none" stroke="#e2e8f0" strokeWidth={0.8} />
      ))}
      {AREAS.map((a, i) => {
        const [x, y] = pt(i, 5);
        const [lx, ly] = pt(i, 6.35);
        return (
          <g key={a.key}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="#e2e8f0" strokeWidth={0.8} />
            <text x={lx} y={ly + 3} textAnchor="middle" fontSize={8.5} fill="#64748b" fontWeight={600}>
              {a.label.replace(" de joc", "")}
            </text>
          </g>
        );
      })}
      {previous && <polygon points={poly(previous)} fill="#94a3b8" fillOpacity={0.15} stroke="#94a3b8" strokeDasharray="3 2" strokeWidth={1} />}
      <polygon points={poly(current)} fill="#be123c" fillOpacity={0.2} stroke="#be123c" strokeWidth={1.6} strokeLinejoin="round" />
      {AREAS.map((a, i) => {
        const v = current[a.key];
        if (!v) return null;
        const [x, y] = pt(i, v);
        return <circle key={a.key} cx={x} cy={y} r={2.4} fill="#be123c" />;
      })}
    </svg>
  );
}
