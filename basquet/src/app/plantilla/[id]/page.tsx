"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Card, Empty, PageHead, Pill, ScoreDots, SectionTitle, dangerLink, secondaryButton, smallButton } from "@/components/ui";
import { PlayerForm } from "@/components/PlayerForm";
import { Radar } from "@/components/Radar";
import { useStore, useTeam } from "@/lib/store";
import { attendance, avg, drillsFor, fmtDate, playerTotals, statusLabel, weakAreas, areaLabel } from "@/lib/analysis";
import { AREAS } from "@/lib/types";
import { LIB_LABEL } from "@/lib/library";

export default function Jugadora() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { remove } = useStore();
  const { players, reports, matches, trainings, library } = useTeam();
  const [editing, setEditing] = useState(false);
  const p = players.find((x) => x.id === id);
  if (!p) return <Empty>No s&apos;ha trobat la jugadora.</Empty>;

  const mine = reports.filter((r) => r.data.playerId === id);
  const last = mine[0];
  const prev = mine[1];
  const tot = playerTotals(matches, id);
  const att = attendance(trainings, id);
  const weak = last ? weakAreas(last.data.scores) : [];
  const recs = weak.length ? drillsFor(library, weak.map((w) => w.key), 3) : [];

  if (editing)
    return (
      <>
        <PageHead title="Editar fitxa" />
        <PlayerForm item={p} onDone={() => setEditing(false)} />
        <button type="button" onClick={() => setEditing(false)} className={`${secondaryButton} mt-3`}>Cancel·lar</button>
        <button
          type="button"
          className={`${dangerLink} mt-6 w-full`}
          onClick={async () => {
            if (!confirm(`Esborrar ${p.data.name} i tots els seus informes?`)) return;
            for (const r of mine) await remove(r.id);
            await remove(p.id);
            router.replace("/plantilla");
          }}
        >
          Esborrar jugadora
        </button>
      </>
    );

  return (
    <>
      <PageHead
        title={p.data.name}
        back="/plantilla"
        action={<button onClick={() => setEditing(true)} className="text-sm font-semibold text-brand">Editar</button>}
        sub={
          <span className="flex flex-wrap items-center gap-2">
            {p.data.number && <span>#{p.data.number}</span>}
            {p.data.position && <span>{p.data.position}</span>}
            {p.data.birthYear && <span>· {p.data.birthYear}</span>}
            {p.data.status !== "activa" && <Pill tone={p.data.status === "lesionada" ? "bad" : "warn"}>{statusLabel(p.data.status)}</Pill>}
          </span>
        }
      />

      {p.data.status === "lesionada" && (
        <Card className="mb-3 border-bad/20 bg-bad-soft/40">
          <p className="font-semibold">{p.data.injury || "Lesionada"}</p>
          <p className="text-sm text-muted">
            {p.data.injurySince && `Des del ${fmtDate(p.data.injurySince)}`}
            {p.data.returnDate && ` · tornada prevista ${fmtDate(p.data.returnDate)}`}
          </p>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Partits" value={tot.games} />
        <Stat label="Punts/partit" value={tot.games ? (tot.pts / tot.games).toFixed(1) : "–"} />
        <Stat label="Entrenos" value={att.pct != null ? `${att.pct}%` : "–"} />
        <Stat label="Minuts/partit" value={tot.games ? Math.round(tot.min / tot.games) : "–"} />
        <Stat label="Rebots/partit" value={tot.games ? (tot.reb / tot.games).toFixed(1) : "–"} />
        <Stat label="Assist./partit" value={tot.games ? (tot.ast / tot.games).toFixed(1) : "–"} />
      </div>

      <SectionTitle action={<Link href={`/informe?jugadora=${id}`} className={smallButton}>+ Informe</Link>}>Últim informe</SectionTitle>
      {!last && <Empty>Encara no hi ha cap informe. Fes-ne un per veure el seu perfil i rebre exercicis recomanats.</Empty>}
      {last && (
        <Card>
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">{fmtDate(last.data.date, { day: "numeric", month: "long", year: "numeric" })}</span>
            <Link href={`/informe?id=${last.id}`} className="text-sm font-semibold text-brand">Editar</Link>
          </div>
          <Radar current={last.data.scores} previous={prev?.data.scores} />
          {prev && <p className="-mt-1 mb-3 text-center text-xs text-muted">Línia discontínua: informe del {fmtDate(prev.data.date)}</p>}
          <ul className="flex flex-col gap-1.5">
            {AREAS.map((a) => {
              const v = last.data.scores[a.key];
              const pv = prev?.data.scores[a.key];
              const diff = v && pv ? v - pv : 0;
              return (
                <li key={a.key} className="flex items-center justify-between text-sm">
                  <span>{a.label}</span>
                  <span className="flex items-center gap-2">
                    {diff !== 0 && <span className={`text-xs font-bold ${diff > 0 ? "text-ok" : "text-bad"}`}>{diff > 0 ? `+${diff}` : diff}</span>}
                    <ScoreDots value={v} />
                  </span>
                </li>
              );
            })}
          </ul>
          <Notes title="Punts forts" text={last.data.strengths} />
          <Notes title="A millorar" text={last.data.improve} />
          <Notes title="Objectius" text={last.data.goals} />
          <Notes title="Notes" text={last.data.notes} />
        </Card>
      )}

      {recs.length > 0 && (
        <>
          <SectionTitle>Per treballar {weak.map((w) => areaLabel(w.key).toLowerCase()).join(" i ")}</SectionTitle>
          <div className="flex flex-col gap-2">
            {recs.map((e) => (
              <Card key={e.id} href={`/biblioteca/${e.id}`} className="!p-3">
                <span className="text-xs font-semibold uppercase text-muted">{LIB_LABEL[e.type]}</span>
                <span className="block font-semibold">{e.title}</span>
              </Card>
            ))}
          </div>
        </>
      )}

      {mine.length > 1 && (
        <>
          <SectionTitle>Historial d&apos;informes</SectionTitle>
          <div className="flex flex-col gap-2">
            {mine.map((r) => (
              <Card key={r.id} href={`/informe?id=${r.id}`} className="flex items-center justify-between !p-3">
                <span>{fmtDate(r.data.date, { day: "numeric", month: "long", year: "numeric" })}</span>
                <span className="font-display text-lg font-bold text-brand">{avg(r.data.scores)?.toFixed(1) ?? "–"}</span>
              </Card>
            ))}
          </div>
        </>
      )}

      {p.data.notes && (
        <>
          <SectionTitle>Notes de la fitxa</SectionTitle>
          <Card><p className="whitespace-pre-wrap text-sm">{p.data.notes}</p></Card>
        </>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-3 py-2.5">
      <div className="font-display text-2xl font-bold leading-none">{value}</div>
      <div className="mt-1 text-[11px] text-muted">{label}</div>
    </div>
  );
}

function Notes({ title, text }: { title: string; text?: string }) {
  if (!text) return null;
  return (
    <div className="mt-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</div>
      <p className="whitespace-pre-wrap text-sm">{text}</p>
    </div>
  );
}
