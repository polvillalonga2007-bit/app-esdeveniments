import { Client, handle_file } from "@gradio/client";
import type { Format, ModelInfo } from "@/lib/models";

export type Entrada = {
  model: ModelInfo;
  prompt: string;
  negatiu: string;
  format: Format;
  durada: number;
  qualitat: string;
  imatge: Blob | null;
};

export type Event =
  | { tipus: "connectant" }
  | { tipus: "cua"; posicio?: number; espera?: number }
  | { tipus: "generant"; progres?: number; text?: string }
  | { tipus: "fet"; url: string }
  | { tipus: "error"; missatge: string };

export const hfToken = () => {
  const t = (process.env.HF_TOKEN || "").trim();
  return t.startsWith("hf_") ? (t as `hf_${string}`) : undefined;
};

/** Mides (múltiples de 32) per a cada format i qualitat. */
function mides(format: Format, alta: boolean): { width: number; height: number } {
  const llarg = alta ? 768 : 512;
  const curt = alta ? 448 : 288; // ~16:9
  if (format === "1:1") return { width: alta ? 576 : 416, height: alta ? 576 : 416 };
  if (format === "16:9") return { width: llarg, height: curt };
  return { width: curt, height: llarg };
}

type Crida = { endpoint: string; args: Record<string, unknown> };

/** Tradueix el formulari als paràmetres que espera cada Space. */
function preparar(e: Entrada): Crida {
  const alta = e.qualitat === "alta";
  const { width, height } = mides(e.format, alta);
  if (e.model.id === "ltx") {
    const ambImatge = !!e.imatge;
    return {
      endpoint: ambImatge ? "/image_to_video" : "/text_to_video",
      args: {
        prompt: e.prompt,
        negative_prompt: e.negatiu,
        input_image_filepath: ambImatge ? handle_file(e.imatge!) : null,
        input_video_filepath: null,
        height_ui: height,
        width_ui: width,
        mode: ambImatge ? "image-to-video" : "text-to-video",
        duration_ui: e.durada,
        ui_frames_to_use: 9,
        seed_ui: 42,
        randomize_seed: true,
        ui_guidance_scale: 1,
        improve_texture_flag: alta,
      },
    };
  }
  if (e.model.id === "wan") {
    return {
      endpoint: "/generate_video",
      args: {
        input_image: handle_file(e.imatge!),
        prompt: e.prompt,
        steps: alta ? 6 : 4,
        negative_prompt: e.negatiu,
        duration_seconds: e.durada,
        guidance_scale: 1,
        guidance_scale_2: 1,
        seed: 42,
        randomize_seed: true,
      },
    };
  }
  throw new Error("Model desconegut");
}

/** Busca la primera URL de fitxer dins la resposta del Space. */
function trobarUrl(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return /^https?:\/\//.test(v) ? v : null;
  if (Array.isArray(v)) {
    for (const x of v) {
      const u = trobarUrl(x);
      if (u) return u;
    }
    return null;
  }
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o.url === "string") return o.url;
    for (const k of ["video", "value", "data"]) {
      const u = trobarUrl(o[k]);
      if (u) return u;
    }
    for (const x of Object.values(o)) {
      const u = trobarUrl(x);
      if (u) return u;
    }
  }
  return null;
}

/** Converteix els errors en anglès dels Spaces en missatges entenedors. */
export function traduirError(raw: unknown): string {
  const t = String(
    raw instanceof Error ? raw.message : typeof raw === "object" ? JSON.stringify(raw) : raw,
  );
  const l = t.toLowerCase();
  if (l.includes("quota") || l.includes("gpu task") || l.includes("exceeded")) {
    const m = t.match(/try again in (\d+):(\d+):(\d+)/i);
    const quan = m && (+m[1] || +m[2])
      ? ` Podràs tornar-ho a provar d'aquí a ${+m[1] ? `${+m[1]} h ` : ""}${+m[2]} min.`
      : "";
    return "Ara no queden prou minuts de GPU gratuïts a Hugging Face (cada vídeo en reserva uns 2 minuts)." + quan + (quan ? "" : " Es tornen a omplir 24 hores després del primer ús.");
  }
  if (l.includes("sleeping") || l.includes("building") || l.includes("starting"))
    return "El servei s'està engegant (estava adormit). Torna-ho a provar d'aquí a un o dos minuts.";
  if (l.includes("queue is full") || l.includes("too many"))
    return "Ara mateix hi ha massa gent fent servir aquest model. Torna-ho a provar en uns minuts.";
  if (l.includes("could not resolve app") || l.includes("not found") || l.includes("404"))
    return "No s'ha trobat el Space d'aquest model a Hugging Face. Potser l'han tret o canviat de nom: prova l'altre model.";
  if (l.includes("unauthorized") || l.includes("401") || l.includes("invalid token"))
    return "La clau de Hugging Face (HF_TOKEN) no és vàlida. Revisa-la a Vercel.";
  if (l.includes("timeout") || l.includes("timed out"))
    return "El servei ha trigat massa a respondre. Prova-ho amb qualitat Ràpida o menys segons.";
  if (l.includes("parameter") || l.includes("argument") || l.includes("endpoint"))
    return "El Space ha canviat la manera de rebre les dades i l'app s'ha d'actualitzar. Prova l'altre model mentrestant.";
  return "No s'ha pogut generar el vídeo. Detall del servei: " + t.slice(0, 240);
}

export async function* generar(e: Entrada): AsyncGenerator<Event> {
  yield { tipus: "connectant" };
  const app = await Client.connect(e.model.space, {
    hf_token: hfToken(),
    events: ["data", "status"],
  });
  const { endpoint, args } = preparar(e);
  const job = app.submit(endpoint, args);
  for await (const msg of job) {
    if (msg.type === "status") {
      if (msg.stage === "error") {
        yield { tipus: "error", missatge: traduirError(msg.message || msg.title || "error") };
        return;
      }
      if (msg.stage === "pending") yield { tipus: "cua", posicio: msg.position, espera: msg.eta };
      if (msg.stage === "generating" || msg.stage === "streaming") {
        const p = msg.progress_data?.[0];
        const progres = p && p.index != null && p.length ? p.index / p.length : undefined;
        yield { tipus: "generant", progres, text: p?.desc || undefined };
      }
    }
    if (msg.type === "data") {
      const url = trobarUrl(msg.data);
      if (url) {
        yield { tipus: "fet", url };
        return;
      }
      yield { tipus: "error", missatge: "El servei ha acabat però no ha retornat cap vídeo." };
      return;
    }
  }
  yield { tipus: "error", missatge: "La connexió amb el servei s'ha tallat abans d'acabar." };
}
