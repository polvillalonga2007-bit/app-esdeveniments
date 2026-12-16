import { COOKIE, checkPassword, passwordConfigured, sessionValue } from "@/lib/server/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!passwordConfigured())
    return Response.json({ missatge: "Falta configurar APP_PASSWORD al servidor." }, { status: 503 });
  const { contrasenya } = (await req.json().catch(() => ({}))) as { contrasenya?: string };
  if (!checkPassword(String(contrasenya || ""))) {
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ missatge: "Contrasenya incorrecta." }, { status: 401 });
  }
  const res = Response.json({ ok: true });
  res.headers.append(
    "set-cookie",
    `${COOKIE}=${sessionValue()}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 90}`,
  );
  return res;
}
