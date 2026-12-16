import { isLoggedIn } from "@/lib/server/auth";
import { hfToken } from "@/lib/server/hf";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Porta el vídeo generat del Space fins al navegador (només dominis de Hugging Face). */
export async function GET(req: Request) {
  if (!(await isLoggedIn())) return new Response("Cal entrar", { status: 401 });
  const u = new URL(req.url).searchParams.get("u") || "";
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    return new Response("Adreça no vàlida", { status: 400 });
  }
  const okHost = url.hostname.endsWith(".hf.space") || url.hostname === "huggingface.co";
  if (url.protocol !== "https:" || !okHost) return new Response("Adreça no permesa", { status: 400 });
  const token = hfToken();
  const r = await fetch(url, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  if (!r.ok || !r.body) return new Response("No s'ha pogut baixar el vídeo", { status: 502 });
  return new Response(r.body, {
    headers: {
      "content-type": r.headers.get("content-type") || "video/mp4",
      "cache-control": "no-store",
    },
  });
}
