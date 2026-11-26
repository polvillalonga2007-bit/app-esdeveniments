import { AREAS, type AreaKey, type Item, type LibEntry, type Match, type Player, type Report, type Training } from "./types";

export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export function fmtDate(d: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  if (!d) return "";
  return new Intl.DateTimeFormat("ca-ES", { ...opts, timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")).replace(".", "");
}

export function fmtDayLong(d: string) {
  const s = fmtDate(d, { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function areaLabel(k: string) {
  return AREAS.find((a) => a.key === k)?.label ?? k;
}

export function latestReport(reports: Item<Report>[], playerId: string) {
  return reports.find((r) => r.data.playerId === playerId);
}

export function avg(scores: Report["scores"]) {
  const v = Object.values(scores).filter((x): x is number => typeof x === "number");
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Mitjana de l'equip per àrea a partir de l'últim informe de cada jugadora (actives i doblants). */
export function teamAreas(players: Item<Player>[], reports: Item<Report>[]) {
  const out: { key: AreaKey; label: string; avg: number | null; n: number }[] = [];
  const latest = players.map((p) => latestReport(reports, p.id)).filter(Boolean) as Item<Report>[];
  for (const a of AREAS) {
    const vals = latest.map((r) => r.data.scores[a.key]).filter((x): x is number => typeof x === "number");
    out.push({ key: a.key, label: a.label, avg: vals.length ? vals.reduce((s, x) => s + x, 0) / vals.length : null, n: vals.length });
  }
  return out;
}

export function weakAreas(scores: Report["scores"], n = 2) {
  return AREAS.map((a) => ({ key: a.key, v: scores[a.key] }))
    .filter((x): x is { key: AreaKey; v: number } => typeof x.v === "number")
    .sort((a, b) => a.v - b.v)
    .slice(0, n)
    .filter((x) => x.v <= 3);
}

export function drillsFor(library: LibEntry[], areas: AreaKey[], limit = 4) {
  const scored = library
    .filter((e) => e.type === "exercici")
    .map((e) => ({ e, s: e.areas.filter((a) => areas.includes(a)).length * 10 + (areas.includes(e.areas[0]) ? 5 : 0) - e.areas.length }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map((x) => x.e);
}

export function result(m: Match) {
  if (m.us == null || m.them == null) return null;
  return m.us > m.them ? "V" : m.us < m.them ? "D" : "E";
}

export function record(matches: Item<Match>[]) {
  const played = matches.filter((m) => result(m.data));
  const w = played.filter((m) => result(m.data) === "V").length;
  const l = played.filter((m) => result(m.data) === "D").length;
  // ratxa: partits seguits sense perdre, des del més recent
  let streak = 0;
  for (const m of played) {
    if (result(m.data) === "D") break;
    streak++;
  }
  const pf = played.reduce((s, m) => s + (m.data.us ?? 0), 0);
  const pa = played.reduce((s, m) => s + (m.data.them ?? 0), 0);
  return { played: played.length, w, l, streak, unbeaten: played.length > 0 && l === 0, pf, pa };
}

export function playerTotals(matches: Item<Match>[], playerId: string) {
  const lines = matches.map((m) => m.data.stats?.[playerId]).filter(Boolean);
  const games = lines.filter((l) => (l!.min ?? 0) > 0 || (l!.pts ?? 0) > 0).length;
  const sum = (k: "min" | "pts" | "reb" | "ast" | "rob" | "per" | "fal") => lines.reduce((s, l) => s + (l![k] ?? 0), 0);
  return { games, min: sum("min"), pts: sum("pts"), reb: sum("reb"), ast: sum("ast"), rob: sum("rob"), per: sum("per"), fal: sum("fal") };
}

export function attendance(trainings: Item<Training>[], playerId: string) {
  const past = trainings.filter((t) => t.data.date <= today() && Object.keys(t.data.attendance ?? {}).length > 0);
  const marked = past.filter((t) => t.data.attendance[playerId]);
  const present = marked.filter((t) => t.data.attendance[playerId] === "present").length;
  return { total: marked.length, present, pct: marked.length ? Math.round((present / marked.length) * 100) : null };
}

export function statusLabel(s: Player["status"]) {
  return s === "activa" ? "Activa" : s === "lesionada" ? "Lesionada" : "Ve a doblar";
}

/** Proposta automàtica d'entrenament de ~90 min a partir dels punts febles de l'equip. */
export function proposeTraining(library: LibEntry[], weak: AreaKey[]): { ref: string; minutes: number; note?: string }[] {
  const byId = (id: string) => library.find((e) => e.id === id);
  const blocks: { ref: string; minutes: number; note?: string }[] = [];
  const used = new Set<string>();
  const add = (id: string | undefined, minutes: number, note?: string) => {
    if (!id || used.has(id) || !byId(id)) return;
    used.add(id);
    blocks.push({ ref: id, minutes, note });
  };
  add("b-dues-pilotes", 8, "Escalfament amb pilota");
  add("b-lliscaments", 5, "Escalfament defensiu");
  const focus = weak.length ? weak : (["lectura", "defensa"] as AreaKey[]);
  for (const a of focus.slice(0, 2)) {
    const ds = drillsFor(library, [a], 6).filter((d) => !used.has(d.id));
    add(ds[0]?.id, 12, `Focus: ${areaLabel(a).toLowerCase()}`);
    add(ds[1]?.id, 10);
  }
  const sys = library.find((e) => e.type === "sistema" && e.areas.some((x) => focus.includes(x)) && !used.has(e.id));
  add(sys?.id ?? "s-5obert", 15, "Sistema 5c0 i després 5c5");
  add("b-3c3-regles", 12, "Joc aplicant el concepte del dia");
  add("b-lliures-fatiga", 8, "Tancar amb tirs lliures");
  return blocks;
}
