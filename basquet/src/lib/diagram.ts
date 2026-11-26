import type { Arrow, ArrowType, Diagram, Step, Token } from "./types";

// Pista: mitja pista en decímetres. Fons a y=0, cistella a (75, 16), línia de mig camp a y=140.
export const COURT = { w: 150, h: 140, basket: { x: 75, y: 16 } };

type Pos = [number, number];
type ArrowSpec = [ArrowType, string, (string | Pos)?];
type StepSpec = {
  o?: Record<string, Pos>;
  x?: Record<string, Pos>;
  c?: Pos[];
  ball?: string;
  a?: ArrowSpec[];
  note?: string;
};

/** Construeix un diagrama a partir d'una descripció curta. Cada pas hereta les posicions del pas anterior,
 *  aplicant-hi els moviments (move, dribble, screen) i les passades. */
export function dia(...specs: StepSpec[]): Diagram {
  const steps: Step[] = [];
  let prev: Step | null = null;
  for (const s of specs) {
    let tokens: Token[] = prev ? advance(prev).tokens : [];
    let ball = prev ? advance(prev).ball : undefined;
    const set = (id: string, t: Token["t"], n: string, p: Pos) => {
      const i = tokens.findIndex((k) => k.id === id);
      const tok = { id, t, n, x: p[0], y: p[1] };
      if (i === -1) tokens = [...tokens, tok];
      else tokens = tokens.map((k, j) => (j === i ? tok : k));
    };
    Object.entries(s.o ?? {}).forEach(([n, p]) => set("o" + n, "o", n, p));
    Object.entries(s.x ?? {}).forEach(([n, p]) => set("x" + n, "x", n, p));
    (s.c ?? []).forEach((p, i) => set("c" + i, "c", "", p));
    if (s.ball) ball = "o" + s.ball;
    const find = (id: string) => tokens.find((k) => k.id === id)!;
    const arrows: Arrow[] = (s.a ?? []).map(([type, from, to]) => {
      const f = find(from.length <= 2 && /^[0-9]$/.test(from) ? "o" + from : from);
      let x2: number, y2: number, toId: string | undefined;
      if (type === "shot" && !to) {
        x2 = COURT.basket.x;
        y2 = COURT.basket.y + 3;
      } else if (typeof to === "string") {
        const t = find(/^[0-9]$/.test(to) ? "o" + to : to);
        toId = t.id;
        x2 = t.x;
        y2 = t.y;
      } else {
        x2 = to![0];
        y2 = to![1];
      }
      return { type, x1: f.x, y1: f.y, x2, y2, pid: f.id, to: toId };
    });
    const step: Step = { tokens, ball, arrows, note: s.note };
    steps.push(step);
    prev = step;
  }
  return { steps };
}

/** Posicions finals d'un pas: on queda cada jugadora després de les fletxes i qui té la pilota. */
export function advance(step: Step): { tokens: Token[]; ball?: string } {
  let ball = step.ball;
  const tokens = step.tokens.map((t) => {
    const mv = step.arrows.find((a) => a.pid === t.id && (a.type === "move" || a.type === "dribble" || a.type === "screen" || a.type === "handoff"));
    if (!mv) return t;
    if (mv.type === "handoff") {
      // mà a mà: qui dona la pilota queda enganxada a la receptora, fent de bloqueig
      const dx = mv.x2 - mv.x1;
      const dy = mv.y2 - mv.y1;
      const len = Math.hypot(dx, dy) || 1;
      const back = Math.min(6, len);
      return { ...t, x: mv.x2 - (dx / len) * back, y: mv.y2 - (dy / len) * back };
    }
    if (mv.type === "screen") {
      // qui bloqueja queda just abans del final de la fletxa
      const dx = mv.x2 - mv.x1;
      const dy = mv.y2 - mv.y1;
      const len = Math.hypot(dx, dy) || 1;
      return { ...t, x: mv.x2 - (dx / len) * 1, y: mv.y2 - (dy / len) * 1 };
    }
    return { ...t, x: mv.x2, y: mv.y2 };
  });
  const ho = step.arrows.find((a) => a.type === "handoff" && a.pid === ball && a.to);
  const pass = ho ?? step.arrows.find((a) => a.type === "pass" && a.pid === ball);
  if (pass) {
    if (pass.to) ball = pass.to;
    else {
      const near = nearest(tokens.filter((t) => t.t === "o"), pass.x2, pass.y2);
      if (near) ball = near.id;
    }
  }
  if (step.arrows.some((a) => a.type === "shot" && a.pid === ball)) ball = undefined;
  return { tokens, ball };
}

export function nearest(tokens: Token[], x: number, y: number, max = 14) {
  let best: Token | undefined;
  let d = max;
  for (const t of tokens) {
    const dd = Math.hypot(t.x - x, t.y - y);
    if (dd < d) {
      d = dd;
      best = t;
    }
  }
  return best;
}

// Posicions habituals
export const P = {
  top: [75, 92] as Pos,
  topL: [52, 90] as Pos,
  topR: [98, 90] as Pos,
  wingL: [20, 68] as Pos,
  wingR: [130, 68] as Pos,
  cornerL: [12, 10] as Pos,
  cornerR: [138, 10] as Pos,
  elbowL: [52, 58] as Pos,
  elbowR: [98, 58] as Pos,
  blockL: [47, 24] as Pos,
  blockR: [103, 24] as Pos,
  shortL: [30, 14] as Pos,
  shortR: [120, 14] as Pos,
  rim: [75, 22] as Pos,
  ft: [75, 58] as Pos,
  half: [75, 132] as Pos,
};
