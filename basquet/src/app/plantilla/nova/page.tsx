"use client";

import { PageHead } from "@/components/ui";
import { PlayerForm } from "@/components/PlayerForm";

export default function NovaJugadora() {
  return (
    <>
      <PageHead title="Nova jugadora" back="/plantilla" />
      <PlayerForm />
    </>
  );
}
