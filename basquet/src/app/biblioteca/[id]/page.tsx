"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Empty, PageHead, Pill, SectionTitle, dangerLink, secondaryButton } from "@/components/ui";
import { DiagramPlayer } from "@/components/DiagramPlayer";
import { DefenseLab } from "@/components/DefenseLab";
import { useStore, useTeam } from "@/lib/store";
import { LIB_LABEL } from "@/lib/library";
import { areaLabel } from "@/lib/analysis";

export default function Entrada() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { remove } = useStore();
  const { library } = useTeam();
  const e = library.find((x) => x.id === id);
  if (!e) return <Empty>No s&apos;ha trobat.</Empty>;
  return (
    <>
      <PageHead
        title={e.title}
        back="/biblioteca"
        action={e.own ? <Link href={`/biblioteca/editar?id=${e.id}`} className="text-sm font-semibold text-brand">Editar</Link> : undefined}
        sub={
          <span className="flex flex-wrap gap-1.5">
            <Pill tone="brand">{LIB_LABEL[e.type]}</Pill>
            {e.areas.map((a) => <Pill key={a}>{areaLabel(a)}</Pill>)}
            {e.minutes ? <Pill>{e.minutes} min</Pill> : null}
          </span>
        }
      />
      <p className="text-[15px] leading-relaxed">{e.summary}</p>
      {e.diagram && e.diagram.steps.length > 0 && <div className="mt-4"><DiagramPlayer diagram={e.diagram} /></div>}
      {(e.players || e.material) && (
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          {e.players && <div className="rounded-xl bg-white p-3"><div className="text-xs text-muted">Jugadores</div>{e.players}</div>}
          {e.material && <div className="rounded-xl bg-white p-3"><div className="text-xs text-muted">Material</div>{e.material}</div>}
        </div>
      )}
      {e.steps && e.steps.length > 0 && (
        <>
          <SectionTitle>Com es fa</SectionTitle>
          <ol className="flex flex-col gap-2">
            {e.steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-[15px]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {e.keys && e.keys.length > 0 && (
        <>
          <SectionTitle>Punts clau</SectionTitle>
          <ul className="flex flex-col gap-1.5 text-[15px]">
            {e.keys.map((s, i) => <li key={i}>✓ {s}</li>)}
          </ul>
        </>
      )}
      {e.variants && e.variants.length > 0 && (
        <>
          <SectionTitle>Variants</SectionTitle>
          <ul className="flex flex-col gap-1.5 text-[15px]">
            {e.variants.map((s, i) => <li key={i}>• {s}</li>)}
          </ul>
        </>
      )}
      {e.type !== "exercici" && e.diagram && e.diagram.steps.some((s) => s.tokens.filter((t) => t.t === "o").length >= 3) && (
        <>
          <SectionTitle>Contra defenses</SectionTitle>
          <DefenseLab diagram={e.diagram} />
        </>
      )}
      <div className="mt-8 flex flex-col gap-3">
        {!e.own && <Link href={`/biblioteca/editar?de=${e.id}`} className={secondaryButton}>Fer-ne una còpia per adaptar-la</Link>}
        {e.own && (
          <button
            type="button"
            className={dangerLink}
            onClick={async () => {
              if (!confirm("Esborrar-la de la biblioteca?")) return;
              await remove(e.id);
              router.replace("/biblioteca");
            }}
          >
            Esborrar
          </button>
        )}
      </div>
    </>
  );
}
