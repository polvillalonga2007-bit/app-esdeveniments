import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "fotograma_sessio";

const secret = () => process.env.APP_PASSWORD || "";

/** Valor de la galeta: depèn de la contrasenya, així canviar-la tanca les sessions. */
const token = () => createHmac("sha256", secret()).update("fotograma:v1").digest("hex");

export const passwordConfigured = () => secret().length > 0;

export function checkPassword(intent: string): boolean {
  const a = Buffer.from(createHmac("sha256", "cmp").update(intent).digest("hex"));
  const b = Buffer.from(createHmac("sha256", "cmp").update(secret()).digest("hex"));
  return passwordConfigured() && timingSafeEqual(a, b);
}

export const sessionValue = token;

export async function isLoggedIn(): Promise<boolean> {
  if (!passwordConfigured()) return false;
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return false;
  const a = Buffer.from(c);
  const b = Buffer.from(token());
  return a.length === b.length && timingSafeEqual(a, b);
}
