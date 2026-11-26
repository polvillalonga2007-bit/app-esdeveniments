"use client";

import Link from "next/link";
import { Card, Logo, SectionTitle, Pill } from "@/components/ui";
import { useStore, useTeam } from "@/lib/store";
import { LIB_LABEL } from "@/lib/library";
import { drillsFor, fmtDate, fmtDayLong, latestReport, record, result, teamAreas, today } from "@/lib/analysis";

export default function Inici() {
  const { coach, logout } = useStore();
  const { players, reports, matches, trainings, library } = useTeam();
  const rec = record(matches);
  const t0 = today();
  const next = trainings.filter((t) => t.data.date >= t0).at(-1);
  const injured = players.filter((p) => p.data.status === "lesionada");
  const stale = players.filter((p) => {
    if (p.data.status === "lesionada") return false;
    const r = latestReport(reports, p.id);
    if (!r) return true;
    return (Date.parse(t0) - Date.parse(r.data.date)) / 86400000 > 45;
  });
  const areas = teamAreas(players.filter((p) => p.data.status !== "lesionada"), reports);
  const rated = areas.filter((a) => a.avg != null);
  const weak = [...rated].sort((a, b) => a.avg! - b.avg!).slice(0, 2);
  const strong = [...rated].sort((a, b) => b.avg! - a.avg!)[0];
  const recs = weak.length ? drillsFor(library, weak.map((w) => w.key), 4) : [];
  const lastMatch = matches[0];

  return (
    <>
      <header className="flex items-center justify-between pb-2 pt-4">
        <Logo />
        <button onClick={logout} className="text-xs font-semibold text-muted">Sortir</button>
      </header>
      <h1 className="mt-3 font-display text-[30px] font-bold leading-tight">Hola, {coach?.name.split(" ")[0]} 👋</h1>

      {players.length === 0 && (
        <Card className="mt-4 border-brand/30 bg-brand-soft/50">
          <p className="font-semibold">Comencem per la plantilla</p>
          <p className="mt-1 text-sm text-muted">Afegeix les jugadores (actives, la lesionada i les que vénen a doblar). Després en podràs fer informes.</p>
          <Link href="/plantilla/nova" className="mt-3 inline-block text-sm font-semibold text-brand">+ Afegir jugadora →</Link>
        </Card>
      )}

      {rec.played > 0 && (
        <div className="mt-4 rounded-3xl bg-ink p-5 text-white">
          <div className="text-xs font-semibold uppercase tracking-wide text-white/60">{rec.unbeaten ? "Temporada invicta" : "Ratxa sense perdre"}</div>
          <div className="mt-1 flex items-end gap-3">
            <span className="font-display text-6xl font-bold leading-none">{rec.unbeaten ? `${rec.w}-0` : rec.streak}</span>
            <span className="pb-1 text-sm text-white/70">{rec.unbeaten ? "partits guanyats, cap derrota" : "partits seguits"}</span>
          </div>
          {lastMatch && result(lastMatch.data) && (
            <p className="mt-3 text-sm text-white/80">
              Últim: {lastMatch.data.home ? "vs" : "a"} {lastMatch.data.rival} · {lastMatch.data.us}-{lastMatch.data.them} ({fmtDate(lastMatch.data.date)})
            </p>
          )}
        </div>
      )}

      <SectionTitle>Proper entrenament</SectionTitle>
      {next ? (
        <Card href={`/entrenament?id=${next.id}`}>
          <p className="font-semibold">{fmtDayLong(next.data.date)}{next.data.time ? ` · ${next.data.time}` : ""}</p>
          <p className="text-sm text-muted">{next.data.goal || `${next.data.blocks.length} blocs`} · {next.data.blocks.reduce((s, b) => s + b.minutes, 0)} min</p>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-muted">No n&apos;hi ha cap de planificat.</p>
          <div className="mt-2 flex gap-4 text-sm font-semibold">
            <Link href="/entrenament?proposta=1" className="text-brand">Proposa&apos;m una sessió →</Link>
            <Link href="/entrenament" className="text-muted">Fer-la jo</Link>
          </div>
        </Card>
      )}

      <SectionTitle>Què treballo?</SectionTitle>
      {rated.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">Quan facis informes de les jugadores, aquí veuràs on està més fort i més fluix l&apos;equip, i quins exercicis et convenen.</p>
          {players.length > 0 && <Link href="/informe" className="mt-2 inline-block text-sm font-semibold text-brand">Fer el primer informe →</Link>}
        </Card>
      ) : (
        <Card>
          <p className="text-sm">
            {weak.length > 0 && <>L&apos;equip està més fluix en <b>{weak.map((w) => w.label.toLowerCase()).join(" i ")}</b>{strong ? <> i més fort en <b>{strong.label.toLowerCase()}</b></> : null}.</>}
          </p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {areas.map((a) => (
              <li key={a.key} className="flex items-center gap-2 text-sm">
                <span className="w-28 shrink-0">{a.label}</span>
                <span className="h-2 flex-1 rounded-full bg-black/5">
                  {a.avg != null && <span className={`block h-2 rounded-full ${weak.some((w) => w.key === a.key) ? "bg-amber-500" : "bg-brand"}`} style={{ width: `${(a.avg / 5) * 100}%` }} />}
                </span>
                <span className="w-8 text-right font-semibold">{a.avg?.toFixed(1) ?? "–"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Mitjana de l&apos;últim informe de {rated[0]?.n ?? 0} jugadores.</p>
          {recs.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Exercicis recomanats</div>
              {recs.map((e) => (
                <Link key={e.id} href={`/biblioteca/${e.id}`} className="flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5">
                  <span className="font-semibold">{e.title}</span>
                  <span className="text-xs text-muted">{LIB_LABEL[e.type]}</span>
                </Link>
              ))}
              <Link href="/entrenament?proposta=1" className="mt-1 text-sm font-semibold text-brand">Muntar una sessió amb això →</Link>
            </div>
          )}
        </Card>
      )}

      {(injured.length > 0 || (stale.length > 0 && players.length > 0)) && (
        <>
          <SectionTitle>Avisos</SectionTitle>
          <div className="flex flex-col gap-2">
            {injured.map((p) => (
              <Card key={p.id} href={`/plantilla/${p.id}`} className="flex items-center justify-between !p-3">
                <span>
                  <span className="font-semibold">{p.data.name}</span>
                  <span className="block text-xs text-muted">{p.data.injury || "Lesionada"}{p.data.returnDate ? ` · torna ${fmtDate(p.data.returnDate)}` : ""}</span>
                </span>
                <Pill tone="bad">Lesionada</Pill>
              </Card>
            ))}
            {stale.length > 0 && (
              <Card className="!p-3">
                <p className="text-sm">
                  <b>{stale.length === 1 ? "1 jugadora" : `${stale.length} jugadores`}</b> sense informe recent: {stale.map((p) => p.data.name.split(" ")[0]).join(", ")}.
                </p>
                <Link href="/informe" className="mt-1 inline-block text-sm font-semibold text-brand">Fer informe →</Link>
              </Card>
            )}
          </div>
        </>
      )}

      <div className="mt-6 grid grid-cols-3 gap-2 text-center text-sm font-semibold">
        <Link href="/informe" className="rounded-2xl border border-line bg-white py-3">+ Informe</Link>
        <Link href="/partit" className="rounded-2xl border border-line bg-white py-3">+ Partit</Link>
        <Link href="/biblioteca/editar" className="rounded-2xl border border-line bg-white py-3">+ Jugada</Link>
      </div>
    </>
  );
}
