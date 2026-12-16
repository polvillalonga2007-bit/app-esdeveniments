import { COOKIE } from "@/lib/server/auth";

export async function POST() {
  const res = Response.json({ ok: true });
  res.headers.append("set-cookie", `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  return res;
}
