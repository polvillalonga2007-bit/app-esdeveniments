// "Contra defenses": posa una defensa simulada sobre una jugada i en treu lectures i solucions de nivell cadet.
// Tot és per regles (sense IA de pagament): posicions típiques de cada defensa, efecte dels bloquejos
// i distància de cada atacant a la defensora més propera.

import { advance } from "./diagram";
import type { Arrow, Diagram, Step, Token } from "./types";

export type DefKind = "home" | "canvis" | "sota" | "z23" | "z32";

export const DEFENSES: { k: DefKind; label: string; desc: string }[] = [
  { k: "home", label: "Individual", desc: "Cadascuna amb la seva i passant per sobre dels bloquejos." },
  { k: "canvis", label: "Canvis", desc: "Individual, però canvien de jugadora a cada bloqueig." },
  { k: "sota", label: "Per sota", desc: "Individual, però passen per sota dels bloquejos (protegeixen la penetració)." },
  { k: "z23", label: "Zona 2-3", desc: "Dues a dalt i tres a baix, defensant espais i no jugadores." },
  { k: "z32", label: "Zona 3-2", desc: "Tres a dalt i dues a baix, per tancar el tir exterior." },
];

const B = { x: 75, y: 16 };
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const big = (n?: string) => n === "4" || n === "5";
const small = (n?: string) => n === "1" || n === "2";

export type Note = { tone: "ok" | "risc" | "sol" | "info"; text: string };
export type DefResult = { frames: Step[]; notes: Note[]; events: string[] };

function where(t: { x: number; y: number }) {
  const d = dist(t, B);
  if (d < 20) return "sota cistella";
  if (t.y < 22 && (t.x < 26 || t.x > 124)) return "a la cantonada";
  if (d > 70) return "fora de la línia de 3";
  if (t.x > 50 && t.x < 100 && t.y < 62) return t.y > 44 ? "al poste alt" : "a la zona";
  return "a mitja distància";
}

function attackers(step: Step) {
  return step.tokens.filter((t) => t.t === "o");
}

function ballOf(step: Step, atts: Token[]) {
  return atts.find((a) => a.id === step.ball) ?? atts[0];
}

// ---------- posicions de la defensa ----------

type ManState = { assign: Record<string, string>; stuck: Record<string, { x: number; y: number; ttl: number }> };

function manDefenders(atts: Token[], ball: Token | undefined, st: ManState): Token[] {
  return Object.entries(st.assign).flatMap(([did, aid]) => {
    const a = atts.find((x) => x.id === aid);
    if (!a) return [];
    const stuck = st.stuck[did];
    if (stuck) return [{ id: did, t: "x" as const, n: did.slice(2), x: stuck.x, y: stuck.y }];
    const onBall = ball && a.id === ball.id;
    const far = ball ? dist(a, ball) > 55 : false;
    const k = onBall ? 0.17 : far ? 0.36 : 0.26;
    let x = a.x + (B.x - a.x) * k;
    const y = a.y + (B.y - a.y) * k;
    if (far) x += (75 - x) * 0.15; // costat d'ajuda: cap al mig
    return [{ id: did, t: "x" as const, n: did.slice(2), x, y }];
  });
}

const ZONES: Record<"z23" | "z32", [number, number][]> = {
  z23: [[58, 66], [92, 66], [44, 26], [75, 24], [106, 26]],
  z32: [[75, 82], [42, 62], [108, 62], [56, 28], [94, 28]],
};

function zoneDefenders(kind: "z23" | "z32", ball: Token | undefined): Token[] {
  const bx = ball?.x ?? 75;
  const by = ball?.y ?? 90;
  const spots = ZONES[kind].map(([x, y], i) => ({ id: `dz${i}`, t: "x" as const, n: "", x: x + (bx - 75) * 0.3, y: y + (i < (kind === "z23" ? 2 : 3) ? (by - 70) * 0.1 : 0) }));
  if (ball) {
    // la defensora més propera surt a la pilota
    let best = spots[0];
    for (const s of spots) if (dist(s, ball) < dist(best, ball)) best = s;
    best.x = best.x + (ball.x - best.x) * 0.75;
    best.y = best.y + (ball.y - best.y) * 0.75;
  }
  return spots;
}

// ---------- jugada contra defensa ----------

export function simulate(diagram: Diagram, kind: DefKind): DefResult {
  const steps = diagram.steps.map((s) => ({
    ...s,
    tokens: s.tokens.filter((t) => t.t !== "x"),
    arrows: s.arrows.filter((a) => !a.pid || !a.pid.startsWith("x")),
  }));
  const frames: Step[] = [];
  const events: string[] = [];
  if (!steps.length) return { frames, notes: [], events };

  const first = attackers(steps[0]);
  const st: ManState = { assign: Object.fromEntries(first.map((a) => [`d-${a.n}`, a.id])), stuck: {} };
  const defOf = (aid: string) => Object.keys(st.assign).find((d) => st.assign[d] === aid);
  const name = (aid: string, toks: Token[]) => `la ${toks.find((t) => t.id === aid)?.n ?? "?"}`;

  const defend = (step: Step) => {
    const atts = attackers(step);
    const ball = ballOf(step, atts);
    return kind === "z23" || kind === "z32" ? zoneDefenders(kind, ball) : manDefenders(atts, ball, st);
  };

  const openest = (step: Step, defs: Token[]) => {
    let best: { a: Token; d: number } | null = null;
    const atts = attackers(step);
    const ball = ballOf(step, atts);
    for (const a of atts) {
      const d = defs.length ? Math.min(...defs.map((x) => dist(a, x))) : 0;
      const db = dist(a, B);
      const threat = db < 30 ? 1.3 : db < 72 ? 1 : 0.5;
      const reach = !ball || a.id === ball.id ? 1.1 : dist(a, ball) > 80 ? 0.5 : 1;
      // marge respecte a una defensa "normal" (en individual, la defensora sempre és a 1/4 del camí cap a cistella)
      const expected = kind === "z23" || kind === "z32" ? 12 : 0.26 * db + 4;
      const score = (d - expected) * threat * reach;
      if (!best || score > best.d) best = { a, d: score };
    }
    return best && best.d >= 6 ? best.a : undefined;
  };

  steps.forEach((step, i) => {
    const defs = defend(step);
    const hl = openest(step, defs);
    frames.push({ ...step, tokens: [...step.tokens, ...defs], hl: hl?.id, note: step.note });

    // efectes dels bloquejos d'aquest pas sobre els passos següents (la defensora triga a recuperar)
    for (const k of Object.keys(st.stuck)) if (--st.stuck[k].ttl <= 0) delete st.stuck[k];
    const atts = attackers(step);
    for (const s of step.arrows.filter((a: Arrow) => a.type === "screen" || a.type === "handoff")) {
      const screener = atts.find((t) => t.id === s.pid);
      if (!screener) continue;
      const ho = s.type === "handoff";
      const target = ho
        ? atts.find((t) => t.id === s.to)
        : atts.filter((t) => t.id !== s.pid).sort((a, b) => dist(a, { x: s.x2, y: s.y2 }) - dist(b, { x: s.x2, y: s.y2 }))[0];
      if (!target || dist(target, { x: s.x2, y: s.y2 }) > 26) continue;
      const what = ho ? "mà a mà" : "bloqueig";
      const dT = defOf(target.id);
      const dS = defOf(screener.id);
      if (!dT || !dS) continue;
      if (kind === "home") {
        st.stuck[dT] = { x: s.x2 + (s.x2 - s.x1) * 0.15, y: s.y2 + (s.y2 - s.y1) * 0.15, ttl: 2 };
        events.push(`Pas ${i + 1}: el ${what} de ${name(screener.id, atts)} deixa enganxada la defensora de ${name(target.id, atts)}.`);
      } else if (kind === "sota") {
        st.stuck[dT] = { x: s.x2 + (B.x - s.x2) * 0.45, y: s.y2 + (B.y - s.y2) * 0.45, ttl: 2 };
        events.push(`Pas ${i + 1}: la defensora de ${name(target.id, atts)} passa per sota del ${what}: ${name(target.id, atts)} té espai per tirar.`);
      } else if (kind === "canvis") {
        st.assign[dT] = screener.id;
        st.assign[dS] = target.id;
        const mis =
          (big(screener.n) && small(target.n)) || (small(screener.n) && big(target.n))
            ? ` Desajust: ${big(screener.n) ? name(screener.id, atts) : name(target.id, atts)} (alta) queda defensada per una jugadora petita, i al revés.`
            : "";
        events.push(`Pas ${i + 1}: canvien al ${what} de ${name(screener.id, atts)} amb ${name(target.id, atts)}.${mis}`);
      }
    }
  });

  // fotograma final: on acaba tothom
  const last = steps[steps.length - 1];
  const end = advance(last);
  const endStep: Step = { tokens: end.tokens, ball: end.ball, arrows: [] };
  const defs = defend(endStep);
  const hl = openest(endStep, defs);
  frames.push({ ...endStep, tokens: [...endStep.tokens, ...defs], hl: hl?.id, note: "Final" });

  // qui queda lliure a cada moment
  frames.forEach((f, i) => {
    const a = f.tokens.find((t) => t.id === f.hl);
    if (a) {
      const label = i === frames.length - 1 ? "Al final" : `Pas ${i + 1}`;
      const extra = a.id === f.ball ? " (té la pilota: pot atacar)" : "";
      events.push(`${label}: la més lliure és la ${a.n}, ${where(a)}${extra}.`);
    }
  });

  return { frames, notes: advice(steps, kind, events), events };
}

// ---------- consells segons la jugada ----------

function features(steps: Step[]) {
  let directScreen = false;
  let offScreen = false;
  let postEntry = false;
  let handoff = false;
  let cuts = 0;
  let highPost = false;
  let baseline = false;
  let corner = false;
  let minOutside = 5;
  for (const s of steps) {
    const atts = attackers(s);
    const ball = ballOf(s, atts);
    minOutside = Math.min(minOutside, atts.filter((a) => dist(a, B) > 62).length);
    for (const a of atts) {
      if (dist(a, { x: 75, y: 58 }) < 14) highPost = true;
      if (a.y < 22 && (a.x < 26 || a.x > 124)) corner = true;
      if (a.y < 30 && ((a.x > 15 && a.x < 52) || (a.x > 98 && a.x < 135))) baseline = true;
    }
    for (const ar of s.arrows) {
      if (ar.type === "screen") {
        const target = atts.filter((t) => t.id !== ar.pid).sort((p, q) => dist(p, { x: ar.x2, y: ar.y2 }) - dist(q, { x: ar.x2, y: ar.y2 }))[0];
        if (target && ball && target.id === ball.id) directScreen = true;
        else offScreen = true;
      }
      if (ar.type === "handoff") handoff = true;
      if (ar.type === "pass" && dist({ x: ar.x2, y: ar.y2 }, B) < 32) postEntry = true;
      if (ar.type === "move" && ar.pid !== ball?.id && dist({ x: ar.x2, y: ar.y2 }, B) < 30) cuts++;
    }
  }
  return { directScreen, offScreen, handoff, screens: directScreen || offScreen || handoff, postEntry, cuts, highPost, baseline, corner, minOutside: steps.length ? minOutside : 0 };
}

function advice(steps: Step[], kind: DefKind, events: string[]): Note[] {
  const f = features(steps);
  const n: Note[] = [];
  if (kind === "home") {
    if (f.directScreen) n.push({ tone: "ok", text: "El bloqueig directe obliga la defensa a decidir. Si la defensora queda enganxada, la base ataca cistella i la bloquejadora continua per rebre." });
    if (f.offScreen) n.push({ tone: "ok", text: "Els bloquejos indirectes alliberen qui rep: que surti fregant l'espatlla de la bloquejadora i rebi a punt de tirar." });
    if (f.cuts) n.push({ tone: "ok", text: "Els talls a cistella fan mal a una individual que mira la pilota. Canvi de ritme abans de tallar." });
    if (f.minOutside < 3) n.push({ tone: "risc", text: "En algun moment hi ha menys de 3 jugadores per fora: les ajudes arriben fàcil. Obre una jugadora a la cantonada." });
    if (f.handoff) n.push({ tone: "ok", text: "Mà a mà: la que rep surt fregant la que li dona i la seva defensora xoca. Si la defensora s'avança per robar-la, la que rep fa porta enrere cap a cistella." });
    n.push({ tone: "sol", text: "Si et neguen la passada, porta enrere (tall per l'esquena). Si la defensa ajuda molt, la passada bona és la de l'altre costat." });
  }
  if (kind === "canvis") {
    if (!f.screens) n.push({ tone: "info", text: "La jugada no té bloquejos, així que els canvis no l'afecten: tot depèn de l'1c1 i dels talls." });
    else {
      n.push({ tone: "risc", text: "Si canvien a cada bloqueig, ningú queda lliure i la jugada es pot aturar." });
      n.push({ tone: "sol", text: "Ataca el desajust: si una pivot defensa la base, 1c1 de cara amb bot. Si una base defensa la pivot, passada ràpida al poste baix." });
      n.push({ tone: "sol", text: "Slip: quan la bloquejadora veu que canviaran, talla a cistella abans de fer el bloqueig." });
      if (f.handoff) n.push({ tone: "sol", text: "Al mà a mà, si canvien, la que ha donat la pilota gira i talla a cistella (dóna i va): sovint queda sola o amb una defensora petita." });
    }
  }
  if (kind === "sota") {
    if (f.handoff) n.push({ tone: "sol", text: "Si passen per sota del mà a mà, la que rep té tir de cara just darrere la companya: que estigui a punt per tirar." });
    if (f.directScreen) n.push({ tone: "sol", text: "Si passen per sota, la base té tir obert darrere el bloqueig. Si no és tiradora, que la pivot torni a bloquejar més amunt (re-bloqueig) per tenir més espai." });
    if (f.offScreen) n.push({ tone: "sol", text: "Si la defensora retalla per sota, la tiradora fa curl: gira cap a dins fregant la bloquejadora i rep a prop de cistella." });
    if (!f.screens) n.push({ tone: "info", text: "Sense bloquejos, passar per sota no canvia res: és com una individual normal." });
    n.push({ tone: "risc", text: "Passar per sota protegeix la penetració: no forcis entrades, castiga amb tir de mitja distància." });
  }
  if (kind === "z23") {
    if (f.screens) n.push({ tone: "risc", text: "Contra zona els bloquejos indirectes perden força: les defensores no persegueixen ningú." });
    if (f.handoff) n.push({ tone: "sol", text: "Contra zona, el mà a mà serveix per moure la pilota d'un forat a l'altre: la que rep ataca l'espai entre dues defensores." });
    n.push(f.highPost
      ? { tone: "ok", text: "La jugada ocupa el poste alt, el gran forat de la 2-3. Des d'allà: tir de mitja, passada a la de sota o a la cantonada." }
      : { tone: "sol", text: "Ningú ocupa el poste alt: posa-hi la 4 o la 5. És el punt feble de la 2-3." });
    n.push(f.corner
      ? { tone: "ok", text: "Hi ha jugadores a la cantonada: la defensora de baix ha de sortir molt lluny." }
      : { tone: "sol", text: "Obre una tiradora a la cantonada per estirar la zona." });
    n.push({ tone: "sol", text: "Pilota ràpida: dues passades d'un costat a l'altre abans que la zona es mogui. I tothom al rebot ofensiu, la zona bloqueja malament." });
  }
  if (kind === "z32") {
    n.push(f.baseline || f.corner
      ? { tone: "ok", text: "La jugada fa servir la línia de fons (cantonada o poste baix): és el punt feble de la 3-2." }
      : { tone: "sol", text: "Posa una jugadora a la línia de fons o a la cantonada: la 3-2 només té dues defensores a baix." });
    if (f.postEntry) n.push({ tone: "ok", text: "L'entrada al poste baix fa mal a la 3-2." });
    n.push({ tone: "sol", text: "Ataca amb dues jugadores a dalt (alineació 2-1-2) perquè la defensora del mig no pugui cobrir les dues." });
    n.push({ tone: "risc", text: "La 3-2 tanca bé el tir de les ales: no et precipitis amb triples des d'allà." });
  }
  if (!events.some((e) => e.includes("la més lliure"))) n.push({ tone: "risc", text: "Amb aquesta defensa ningú queda clarament lliure: caldrà una segona opció o 1c1." });
  return n;
}
