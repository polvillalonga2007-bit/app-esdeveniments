import { isLoggedIn } from "@/lib/server/auth";
import { generar, hfToken, traduirError, type Event } from "@/lib/server/hf";
import { FORMATS, modelPerId, type Format } from "@/lib/models";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

const MAX_IMATGE = 4 * 1024 * 1024;

const json = (status: number, missatge: string) =>
  Response.json({ missatge }, { status });

export async function POST(req: Request) {
  if (!(await isLoggedIn())) return json(401, "Cal entrar amb la contrasenya.");
  if (!hfToken())
    return json(503, "No hi ha cap servei de vídeo configurat (falta HF_TOKEN al servidor).");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json(400, "No s'han pogut llegir les dades del formulari.");
  }
  const model = modelPerId(String(form.get("model") || ""));
  const prompt = String(form.get("prompt") || "").trim().slice(0, 1500);
  const negatiu = String(form.get("negatiu") || "").trim().slice(0, 800);
  const format = String(form.get("format") || "") as Format;
  const durada = Number(form.get("durada"));
  const qualitat = String(form.get("qualitat") || "");
  const fitxer = form.get("imatge");
  const imatge = fitxer instanceof Blob && fitxer.size > 0 ? fitxer : null;

  if (!model) return json(400, "Model desconegut.");
  if (!prompt) return json(400, "Escriu una descripció del vídeo.");
  if (!FORMATS.some((f) => f.id === format) || !model.formats.includes(format))
    return json(400, "Aquest format no està disponible per a aquest model.");
  if (!model.durades.includes(durada)) return json(400, "Durada no vàlida per a aquest model.");
  if (!model.qualitats.some((q) => q.id === qualitat)) return json(400, "Qualitat no vàlida.");
  if (model.imatgeObligatoria && !imatge) return json(400, "Aquest model necessita una imatge.");
  if (imatge && !model.imatge) return json(400, "Aquest model no accepta imatges.");
  if (imatge && imatge.size > MAX_IMATGE) return json(400, "La imatge és massa gran (màxim 4 MB).");
  if (imatge && !/^image\/(jpeg|png|webp)$/.test(imatge.type))
    return json(400, "La imatge ha de ser JPG, PNG o WEBP.");

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (e: Event) => ctrl.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        for await (const ev of generar({ model, prompt, negatiu, format, durada, qualitat, imatge })) {
          send(ev);
        }
      } catch (err) {
        console.error("generar", err);
        send({ tipus: "error", missatge: traduirError(err) });
      } finally {
        ctrl.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
