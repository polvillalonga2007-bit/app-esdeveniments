// Llegeix resultats enganxats (text copiat de la web de la federació, d'un PDF o escrit a mà)
// i els converteix en partits. No cal cap servei extern: tot es fa al navegador.

export type ParsedGame = {
  date: string; // yyyy-mm-dd o ""
  home: string;
  away: string;
  hs?: number;
  as?: number;
  raw: string;
};

export function norm(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Coincidència tolerant: totes les paraules de la "clau" apareixen al nom (en qualsevol ordre). */
export function sameTeam(name: string, key: string) {
  const n = ` ${norm(name)} `;
  const words = norm(key).split(" ").filter(Boolean);
  return words.length > 0 && words.every((w) => n.includes(` ${w} `));
}

/** Clau curta per comparar rivals comuns: treu paraules genèriques. */
const STOP = new Set(["cb", "cbf", "club", "basquet", "bc", "ce", "ue", "ae", "aec", "sesc", "femeni", "fem", "cadet", "de", "del", "la", "el", "l", "d", "i", "a", "b", "c"]);
export function teamKey(name: string) {
  return norm(name)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w))
    .join(" ");
}

/** Mateix equip si les paraules clau d'un estan totes dins l'altre ("osona blanc" ⊂ "osona blanc ova projects"). */
export function sameKey(a: string, b: string) {
  const A = teamKey(a).split(" ").filter(Boolean);
  const Bw = teamKey(b).split(" ").filter(Boolean);
  if (!A.length || !Bw.length) return false;
  const [short, long] = A.length <= Bw.length ? [A, Bw] : [Bw, A];
  return short.every((w) => long.includes(w));
}

function isoDate(d: string, m: string, y?: string) {
  const now = new Date();
  let year = y ? Number(y.length === 2 ? `20${y}` : y) : 0;
  const month = Number(m);
  if (!year) {
    // temporada set-jun: de setembre a desembre és l'any que va començar la temporada
    const sy = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
    year = month >= 8 ? sy : sy + 1;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(Number(d)).padStart(2, "0")}`;
}

const DATE = /(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?/;
const SCORE = /(?:^|\s)(\d{1,3})\s*[-–:]\s*(\d{1,3})(?=\s|$)/;
const TIME = /\b\d{1,2}[:h]\d{2}\b/g;
const NOISE = /\b(jornada|j\d+|pista|pavell[oó]|poliesportiu|complex|camp|acta|veure|resultat|local|visitant|partit|dissabte|diumenge|divendres|dilluns|dimarts|dimecres|dijous|ds|dg)\b.*$/i;

function clean(t: string) {
  return t
    .replace(DATE, " ")
    .replace(TIME, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s|·•\-–:]+|[\s|·•\-–:]+$/g, "")
    .trim();
}

function cleanTeam(t: string) {
  return clean(t).replace(NOISE, "").replace(/^\d+\s+/, "").trim();
}

/**
 * Accepta diversos formats:
 *  "12/10/2026  BADAL MANRESA CBF 3  54 - 31  CB XYZ"
 *  "BADAL MANRESA CBF 3 54-31 CB XYZ"
 *  o en tres línies: "BADAL MANRESA CBF 3" / "54 - 31" / "CB XYZ"
 *  També partits sense resultat (futurs): "19/12  EQUIP A - EQUIP B" o "EQUIP A vs EQUIP B".
 */
export function parseResults(text: string): ParsedGame[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\t+/g, "  ").trim())
    .filter(Boolean);
  const out: ParsedGame[] = [];
  let lastDate = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dm = line.match(DATE);
    if (dm) lastDate = isoDate(dm[1], dm[2], dm[3]);
    const noDate = line.replace(DATE, " ");
    const sm = noDate.replace(TIME, " ").match(SCORE);
    if (sm) {
      const idx = noDate.replace(TIME, (x) => " ".repeat(x.length)).search(SCORE);
      let left = cleanTeam(noDate.slice(0, idx));
      let right = cleanTeam(noDate.slice(idx + sm[0].length));
      let raw = line;
      // format en línies separades
      if (!left && i > 0) {
        left = cleanTeam(lines[i - 1]);
        raw = `${lines[i - 1]} ${raw}`;
      }
      if (!right && i + 1 < lines.length && !SCORE.test(lines[i + 1])) {
        right = cleanTeam(lines[i + 1]);
        raw = `${raw} ${lines[i + 1]}`;
        i++;
      }
      if (left.length >= 3 && right.length >= 3) {
        out.push({ date: lastDate, home: left, away: right, hs: Number(sm[1]), as: Number(sm[2]), raw });
      }
      continue;
    }
    // partit pendent: "A vs B" o "A - B"
    const vm = noDate.replace(TIME, " ").match(/^(.{3,}?)\s+(?:vs\.?|contra|[-–])\s+(.{3,})$/i);
    if (vm && lastDate) {
      const left = cleanTeam(vm[1]);
      const right = cleanTeam(vm[2]);
      if (left.length >= 3 && right.length >= 3 && !/\d{2,}/.test(left + right)) out.push({ date: lastDate, home: left, away: right, raw: line });
    }
  }
  return out;
}

/** Passa d'un partit "A vs B" al punt de vista d'un equip concret. */
export function fromView(g: ParsedGame, team: string) {
  const isHome = sameTeam(g.home, team);
  const isAway = !isHome && sameTeam(g.away, team);
  if (!isHome && !isAway) return null;
  return {
    date: g.date,
    home: isHome,
    rival: isHome ? g.away : g.home,
    us: isHome ? g.hs : g.as,
    them: isHome ? g.as : g.hs,
  };
}
