import { AREAS, type AreaKey, type Item, type LibEntry, type Match, type Player, type Report, type Training } from "./types";
import { sameKey } from "./import";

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

// ---------- Rivals (a partir dels resultats, sense estadístiques individuals) ----------


export function rivalNames(scouting: Item<Match>[], matches: Item<Match>[]) {
  const names: string[] = [];
  for (const n of [...scouting.map((m) => m.data.scoutOf ?? ""), ...matches.map((m) => m.data.rival)]) {
    if (n && !names.some((x) => sameKey(x, n))) names.push(n);
  }
  return names;
}

export function scoutReport(rival: string, scouting: Item<Match>[], matches: Item<Match>[]) {
  const games = scouting.filter((m) => m.data.scoutOf && sameKey(m.data.scoutOf, rival));
  const rec = record(games);
  const n = rec.played || 1;
  const ppg = rec.pf / n;
  const papg = rec.pa / n;
  const played = games.filter((g) => result(g.data));
  const margins = played.map((g) => (g.data.us ?? 0) - (g.data.them ?? 0));
  const close = margins.filter((d) => Math.abs(d) <= 8).length;
  const big = margins.filter((d) => d >= 20).length;
  const heavy = margins.filter((d) => d <= -20).length;
  const homeG = played.filter((g) => g.data.home);
  const awayG = played.filter((g) => !g.data.home);
  const homeAvg = homeG.length ? homeG.reduce((s, g) => s + (g.data.us! - g.data.them!), 0) / homeG.length : null;
  const awayAvg = awayG.length ? awayG.reduce((s, g) => s + (g.data.us! - g.data.them!), 0) / awayG.length : null;

  // els nostres partits contra aquest rival
  const vsUs = matches.filter((m) => sameKey(m.data.rival, rival));

  // rivals comuns: com els ha anat a ells i com ens ha anat a nosaltres
  const ours = matches.filter((m) => result(m.data));
  const common = played
    .map((g) => {
      const us = ours.filter((m) => sameKey(m.data.rival, g.data.rival));
      if (!us.length) return null;
      const ourDiff = us.reduce((s, m) => s + (m.data.us! - m.data.them!), 0) / us.length;
      return { opponent: g.data.rival, theirDiff: g.data.us! - g.data.them!, ourDiff };
    })
    .filter(Boolean) as { opponent: string; theirDiff: number; ourDiff: number }[];

  // la nostra mitjana, per comparar
  const our = record(ours);
  const ourPpg = our.played ? our.pf / our.played : null;
  const ourPapg = our.played ? our.pa / our.played : null;

  const tips: string[] = [];
  if (rec.played === 0) {
    tips.push("Encara no hi ha resultats d'aquest rival. Enganxa'ls des de la web de la federació a Partits → Importar.");
  } else {
    if (ourPapg != null && ppg > ourPapg + 10) tips.push(`Fan ${ppg.toFixed(0)} punts per partit, bastant per sobre del que encaixem nosaltres (${ourPapg.toFixed(0)}). Prioritat: tornar a defensar ràpid i tancar el rebot defensiu per treure'ls punts fàcils.`);
    else if (ppg < 35) tips.push(`Anoten poc (${ppg.toFixed(0)} per partit). Si els fem jugar llarg en atac amb una defensa individual sòlida i sense regalar contraatacs, els costarà molt.`);
    if (papg > 50) tips.push(`Encaixen molts punts (${papg.toFixed(0)} per partit): corre al contraatac i ataca ràpid abans que s'organitzin.`);
    else if (papg < 35) tips.push(`Defensen bé (només encaixen ${papg.toFixed(0)}). Paciència en atac: passades, bloquejos directes i bon tir lliure poden decidir el partit.`);
    if (close >= Math.max(2, played.length / 2)) tips.push("Juguen molts partits ajustats: prepara situacions de final de partit (últim minut, faltes, tir lliure sota pressió).");
    if (big >= 2) tips.push("Han guanyat de molt diverses vegades: compte amb una ratxa inicial. Un temps mort aviat si ens fan un parcial.");
    if (heavy >= 2) tips.push("Han perdut de molt contra alguns equips: quan van per sota es poden enfonsar. Començar fort és clau.");
    if (homeAvg != null && awayAvg != null && homeAvg - awayAvg > 15) tips.push("Són molt més forts a casa seva que fora.");
    const better = common.filter((c) => c.theirDiff > c.ourDiff + 5).length;
    const worse = common.filter((c) => c.ourDiff > c.theirDiff + 5).length;
    if (common.length) {
      if (worse > better) tips.push(`Contra els rivals comuns ens ha anat millor a nosaltres (${worse} de ${common.length}). Som favorites, però a cadet cada partit és diferent: concentració.`);
      else if (better > worse) tips.push(`Contra els rivals comuns els ha anat millor a ells (${better} de ${common.length}). Partit per preparar a fons.`);
      else tips.push("Contra els rivals comuns estem força igualades.");
    }
  }
  return { games, rec, ppg, papg, close, homeAvg, awayAvg, vsUs, common, ourPpg, ourPapg, tips };
}
