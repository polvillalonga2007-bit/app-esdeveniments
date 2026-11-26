# Clutch (abans Banqueta)

App personal per planificar un equip de bàsquet: plantilla, informes per jugadora, partits amb estadístiques,
entrenaments amb llista, biblioteca d'exercicis/sistemes/jugades amb pissarra, i anàlisi "Què treballo?".

- Next.js 15 (tot client), Supabase (taules `bq_*`, accés només per funcions `bq_*`), migració a `supabase/migrations`.
- Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- La biblioteca inicial és a `src/lib/library.ts` (els diagrames es construeixen amb `dia()` de `src/lib/diagram.ts`).
