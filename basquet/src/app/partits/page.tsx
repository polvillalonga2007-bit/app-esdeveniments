"use client";

import Link from "next/link";
import { Card, Empty, PageHead, SectionTitle, smallButton } from "@/components/ui";
import { useTeam } from "@/lib/store";
import { fmtDate, playerTotals, record, result } from "@/lib/analysis";

export default function Partits() {
  const { matches, players } = useTeam();
  const rec = record(matches);
  const totals = players
    .map((p) => ({ p, t: playerTotals(matches, p.id) }))
    .filter((x) => x.t.games > 0)
    .sort((a, b) => b.t.min - a.t.min);
  const maxMin = Math.max(1, ...totals.map((x) => x.t.min));

  return (
    <>
      <PageHead title="Partits" action={<Link href="/partit" className={smallButton}>+ Partit</Link>} />
      {rec.played > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <Big label="Balanç" value={`${rec.w}-${rec.l}`} />
          <Big label={rec.unbeaten ? "Imbatudes" : "Ratxa sense perdre"} value={rec.streak} />
          <Big label="Diferència" value={`${rec.pf - rec.pa > 0 ? "+" : ""}${rec.pf - rec.pa}`} />
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link href="/importar" className="flex h-11 items-center justify-center rounded-2xl border border-line bg-white text-sm font-semibold">Importar resultats</Link>
        <Link href="/rivals" className="flex h-11 items-center justify-center rounded-2xl border border-line bg-white text-sm font-semibold">Analitzar rivals</Link>
      </div>
      <SectionTitle>Calendari i resultats</SectionTitle>
      {matches.length === 0 && <Empty>Afegeix el primer partit amb el resultat i les estadístiques de cada jugadora.</Empty>}
      <div className="flex flex-col gap-2">
        {matches.map((m) => {
          const r = result(m.data);
          return (
            <Card key={m.id} href={`/partit?id=${m.id}`} className="flex items-center gap-3 !p-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold ${
                  r === "V" ? "bg-ok-soft text-ok" : r === "D" ? "bg-bad-soft text-bad" : "bg-black/5 text-muted"
                }`}
              >
                {r ?? "·"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{m.data.home ? "vs" : "a"} {m.data.rival}</span>
                <span className="block text-xs text-muted">{fmtDate(m.data.date, { weekday: "short", day: "numeric", month: "short" })}{m.data.competition ? ` · ${m.data.competition}` : ""}</span>
              </span>
              {m.data.us != null && m.data.them != null && (
                <span className="font-display text-xl font-bold">{m.data.us}-{m.data.them}</span>
              )}
            </Card>
          );
        })}
      </div>

      {totals.length > 0 && (
        <>
          <SectionTitle>Minuts jugats a la temporada</SectionTitle>
          <Card>
            <p className="mb-3 text-xs text-muted">A cadet és important repartir minuts. Aquí veus si alguna jugadora en té massa pocs.</p>
            <ul className="flex flex-col gap-2">
              {totals.map(({ p, t }) => (
                <li key={p.id} className="text-sm">
                  <div className="flex justify-between">
                    <span>{p.data.name}</span>
                    <span className="text-muted">{t.min} min · {t.pts} pts · {t.games} PJ</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-black/5">
                    <div className="h-2 rounded-full bg-brand" style={{ width: `${(t.min / maxMin) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </>
  );
}

function Big({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-ink px-3 py-3 text-white">
      <div className="font-display text-3xl font-bold leading-none">{value}</div>
      <div className="mt-1 text-[11px] text-white/70">{label}</div>
    </div>
  );
}
