"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Card, Empty, PageHead, Pill, SectionTitle, smallButton } from "@/components/ui";
import { useStore, useTeam } from "@/lib/store";
import { fmtDate, result, rivalNames, scoutReport, today } from "@/lib/analysis";
import { teamKey } from "@/lib/import";

export default function Page() {
  return (
    <Suspense>
      <Rivals />
    </Suspense>
  );
}

function Rivals() {
  const q = useSearchParams();
  const nom = q.get("nom");
  return nom ? <Detail nom={nom} /> : <List />;
}

function List() {
  const { matches, scouting } = useTeam();
  const next = [...matches].reverse().find((m) => m.data.date >= today() && m.data.us == null);
  const names = rivalNames(scouting, matches);
  return (
    <>
      <PageHead title="Rivals" back="/partits" sub="Anàlisi a partir dels resultats de cada equip." action={<Link href="/importar?rival=" className={smallButton}>+ Rival</Link>} />
      {next && (
        <Card href={`/rivals?nom=${encodeURIComponent(next.data.rival)}`} className="!bg-ink text-white">
          <span className="text-xs uppercase tracking-wide text-white/70">Proper partit · {fmtDate(next.data.date, { weekday: "short", day: "numeric", month: "short" })}</span>
          <span className="mt-1 block font-display text-2xl font-bold">{next.data.home ? "vs" : "a"} {next.data.rival}</span>
          <span className="mt-1 block text-sm text-white/80">Toca per veure l&apos;anàlisi →</span>
        </Card>
      )}
      <SectionTitle>Equips</SectionTitle>
      {names.length === 0 && <Empty>Importa els teus partits i els d&apos;un rival per veure&apos;n l&apos;anàlisi.</Empty>}
      <div className="flex flex-col gap-2">
        {names.map((n) => {
          const r = scoutReport(n, scouting, matches);
          return (
            <Card key={n} href={`/rivals?nom=${encodeURIComponent(n)}`} className="flex items-center justify-between gap-3 !p-3">
              <span className="min-w-0 truncate font-semibold">{n}</span>
              {r.rec.played > 0 ? <Pill>{r.rec.w}-{r.rec.l}</Pill> : <Pill tone="warn">Sense dades</Pill>}
            </Card>
          );
        })}
      </div>
    </>
  );
}

function Detail({ nom }: { nom: string }) {
  const { matches, scouting } = useTeam();
  const { remove } = useStore();
  const r = scoutReport(nom, scouting, matches);
  const n = r.rec.played;
  const sign = (x: number) => `${x > 0 ? "+" : ""}${Math.round(x)}`;
  return (
    <>
      <PageHead title={nom} back="/rivals" action={<Link href={`/importar?rival=${encodeURIComponent(nom)}`} className={smallButton}>Importar</Link>} />
      {n > 0 && (
        <div className="grid grid-cols-3 gap-2">
          <Big label="Balanç" value={`${r.rec.w}-${r.rec.l}`} />
          <Big label="Punts a favor" value={r.ppg.toFixed(0)} sub={r.ourPpg != null ? `nosaltres ${r.ourPpg.toFixed(0)}` : undefined} />
          <Big label="Punts en contra" value={r.papg.toFixed(0)} sub={r.ourPapg != null ? `nosaltres ${r.ourPapg.toFixed(0)}` : undefined} />
        </div>
      )}

      <SectionTitle>Què faria</SectionTitle>
      <Card>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-5">
          {r.tips.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Són pistes a partir dels marcadors: no substitueixen veure&apos;ls jugar.</p>
      </Card>

      {r.common.length > 0 && (
        <>
          <SectionTitle>Rivals comuns</SectionTitle>
          <Card className="!p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="px-3 py-2 font-medium">Contra</th>
                  <th className="w-16 px-3 py-2 text-right font-medium">Ells</th>
                  <th className="w-24 px-3 py-2 text-right font-medium">Nosaltres</th>
                </tr>
              </thead>
              <tbody>
                {r.common.map((c, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="max-w-0 truncate px-3 py-2">{c.opponent}</td>
                    <td className={`px-3 py-2 text-right font-semibold ${c.theirDiff >= 0 ? "text-ok" : "text-bad"}`}>{sign(c.theirDiff)}</td>
                    <td className={`px-3 py-2 text-right font-semibold ${c.ourDiff >= 0 ? "text-ok" : "text-bad"}`}>{sign(c.ourDiff)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <p className="mt-1.5 text-xs text-muted">Diferència de punts contra el mateix equip.</p>
        </>
      )}

      {r.vsUs.length > 0 && (
        <>
          <SectionTitle>Contra nosaltres</SectionTitle>
          <div className="flex flex-col gap-2">
            {r.vsUs.map((m) => (
              <Card key={m.id} href={`/partit?id=${m.id}`} className="flex items-center justify-between !p-3 text-sm">
                <span>{fmtDate(m.data.date, { weekday: "short", day: "numeric", month: "short" })} · {m.data.home ? "a casa" : "fora"}</span>
                <span className="font-display text-lg font-bold">{m.data.us != null ? `${m.data.us}-${m.data.them}` : "per jugar"}</span>
              </Card>
            ))}
          </div>
        </>
      )}

      <SectionTitle>Els seus resultats</SectionTitle>
      {r.games.length === 0 && <Empty>Copia els resultats d&apos;aquest equip de la web de la federació i enganxa&apos;ls amb el botó Importar.</Empty>}
      <div className="flex flex-col gap-2">
        {r.games.map((m) => {
          const res = result(m.data);
          return (
            <Card key={m.id} className="flex items-center gap-3 !p-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${res === "V" ? "bg-ok-soft text-ok" : res === "D" ? "bg-bad-soft text-bad" : "bg-black/5 text-muted"}`}>{res ?? "·"}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{m.data.home ? "vs" : "a"} {m.data.rival}</span>
                <span className="block text-xs text-muted">{fmtDate(m.data.date, { day: "numeric", month: "short" })}</span>
              </span>
              {m.data.us != null && <span className="font-display text-lg font-bold">{m.data.us}-{m.data.them}</span>}
              <button type="button" aria-label="Treure" className="px-1 text-muted" onClick={() => remove(m.id)}>
                ×
              </button>
            </Card>
          );
        })}
      </div>
      {teamKey(nom) === "" && <p className="mt-3 text-xs text-muted">Nom massa genèric per comparar rivals comuns.</p>}
    </>
  );
}

function Big({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-2xl bg-ink px-3 py-3 text-white">
      <div className="font-display text-3xl font-bold leading-none">{value}</div>
      <div className="mt-1 text-[11px] text-white/70">{label}</div>
      {sub && <div className="text-[11px] text-white/50">{sub}</div>}
    </div>
  );
}
