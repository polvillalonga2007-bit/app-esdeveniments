"use client";

import Link from "next/link";
import { Card, Empty, PageHead, Pill, smallButton } from "@/components/ui";
import { useTeam } from "@/lib/store";
import { attendance, avg, fmtDate, latestReport, statusLabel } from "@/lib/analysis";

export default function Plantilla() {
  const { players, reports, trainings } = useTeam();
  const groups = [
    { title: "Actives", list: players.filter((p) => p.data.status === "activa") },
    { title: "Lesionades", list: players.filter((p) => p.data.status === "lesionada") },
    { title: "Vénen a doblar", list: players.filter((p) => p.data.status === "doblant") },
  ];
  return (
    <>
      <PageHead
        title="Plantilla"
        sub={`${players.length} jugadores`}
        action={<Link href="/plantilla/nova" className={smallButton}>+ Jugadora</Link>}
      />
      {players.length === 0 && <Empty>Afegeix les teves jugadores per començar a fer-ne informes.</Empty>}
      {groups.map((g) =>
        g.list.length ? (
          <section key={g.title} className="mb-5">
            <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted">{g.title} · {g.list.length}</h2>
            <div className="flex flex-col gap-2">
              {g.list.map((p) => {
                const r = latestReport(reports, p.id);
                const a = r ? avg(r.data.scores) : null;
                const att = attendance(trainings, p.id);
                return (
                  <Card key={p.id} href={`/plantilla/${p.id}`} className="flex items-center gap-3 !p-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-white">
                      {p.data.number || "–"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.data.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {[p.data.position, r ? `informe ${fmtDate(r.data.date)}` : "sense informe", att.pct != null ? `${att.pct}% entrenos` : null].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {p.data.status !== "activa" && <Pill tone={p.data.status === "lesionada" ? "bad" : "warn"}>{statusLabel(p.data.status)}</Pill>}
                    {a != null && <span className="font-display text-xl font-bold text-brand">{a.toFixed(1)}</span>}
                  </Card>
                );
              })}
            </div>
          </section>
        ) : null,
      )}
    </>
  );
}
