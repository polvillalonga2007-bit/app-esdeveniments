"use client";

import Link from "next/link";
import { Card, Empty, PageHead, SectionTitle, smallButton } from "@/components/ui";
import { useTeam } from "@/lib/store";
import { fmtDate, today } from "@/lib/analysis";
import type { Item, Training } from "@/lib/types";

export default function Entrenaments() {
  const { trainings, library } = useTeam();
  const t0 = today();
  const upcoming = trainings.filter((t) => t.data.date >= t0).reverse();
  const past = trainings.filter((t) => t.data.date < t0);
  const row = (t: Item<Training>) => {
    const mins = t.data.blocks.reduce((s, b) => s + (b.minutes || 0), 0);
    const present = Object.values(t.data.attendance ?? {}).filter((a) => a === "present").length;
    const first = t.data.blocks.map((b) => library.find((e) => e.id === b.ref)?.title).filter(Boolean).slice(0, 2).join(", ");
    return (
      <Card key={t.id} href={`/entrenament?id=${t.id}`} className="!p-3">
        <div className="flex items-baseline justify-between">
          <span className="font-semibold">{fmtDate(t.data.date, { weekday: "long", day: "numeric", month: "short" })}{t.data.time ? ` · ${t.data.time}` : ""}</span>
          <span className="text-xs text-muted">{mins} min{present ? ` · ${present} presents` : ""}</span>
        </div>
        <p className="truncate text-sm text-muted">{t.data.goal || first || "Sense exercicis"}</p>
      </Card>
    );
  };
  return (
    <>
      <PageHead title="Entrenaments" action={<Link href="/entrenament" className={smallButton}>+ Sessió</Link>} />
      {trainings.length === 0 && (
        <Empty>
          Planifica la sessió amb exercicis de la biblioteca i passa llista.
          <br />
          <Link href="/entrenament?proposta=1" className="mt-3 inline-block font-semibold text-brand">Proposa&apos;m una sessió →</Link>
        </Empty>
      )}
      {upcoming.length > 0 && (
        <>
          <SectionTitle>Properes</SectionTitle>
          <div className="flex flex-col gap-2">{upcoming.map(row)}</div>
        </>
      )}
      {past.length > 0 && (
        <>
          <SectionTitle>Fetes</SectionTitle>
          <div className="flex flex-col gap-2">{past.map(row)}</div>
        </>
      )}
    </>
  );
}
