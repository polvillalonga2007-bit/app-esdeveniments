import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  { auth: { persistSession: false } },
);

const messages: Record<string, string> = {
  SESSIO_INVALIDA: "La sessió ha caducat. Torna a entrar.",
  CONTRASENYA_CURTA: "La contrasenya ha de tenir almenys 8 caràcters.",
  EMAIL_JA_EXISTEIX: "Ja hi ha un compte amb aquest correu. Prova d'entrar.",
  LOGIN_INCORRECTE: "Correu o contrasenya incorrectes.",
  NO_TROBAT: "No s'ha trobat.",
};

export function errorText(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? "";
  for (const key of Object.keys(messages)) if (msg.includes(key)) return messages[key];
  return "Alguna cosa no ha anat bé. Torna-ho a provar.";
}

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data as T;
}
