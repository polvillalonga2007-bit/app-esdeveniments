"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EXEMPLES, FORMATS, MODELS, modelPerId, type Format } from "@/lib/models";
import { desar, esborrar, esborrarTot, llistar, type Registre } from "@/lib/historial";

type Estat =
  | { fase: "repos" }
  | { fase: "enviant" }
  | { fase: "cua"; posicio?: number; espera?: number }
  | { fase: "generant"; progres?: number; text?: string }
  | { fase: "baixant" }
  | { fase: "error"; missatge: string };

type Event =
  | { tipus: "connectant" }
  | { tipus: "cua"; posicio?: number; espera?: number }
  | { tipus: "generant"; progres?: number; text?: string }
  | { tipus: "fet"; url: string }
  | { tipus: "error"; missatge: string };

const MAX_COSTAT = 1280;

const PROPORCIO: Record<Format, number> = { "9:16": 9 / 16, "16:9": 16 / 9, "1:1": 1 };

/**
 * Retalla la imatge (pel centre) al format triat i la redueix, al navegador,
 * abans d'enviar-la. Així el vídeo surt amb el format escollit.
 */
async function prepararImatge(f: File, format: Format): Promise<Blob> {
  const bmp = await createImageBitmap(f);
  const objectiu = PROPORCIO[format];
  let sw = bmp.width, sh = bmp.height;
  if (sw / sh > objectiu) sw = Math.round(sh * objectiu);
  else sh = Math.round(sw / objectiu);
  const sx = Math.round((bmp.width - sw) / 2), sy = Math.round((bmp.height - sh) / 2);
  const escala = Math.min(1, MAX_COSTAT / Math.max(sw, sh));
  const c = document.createElement("canvas");
  c.width = Math.round(sw * escala);
  c.height = Math.round(sh * escala);
  c.getContext("2d")!.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return new Promise((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error("No s'ha pogut llegir la imatge"))), "image/jpeg", 0.9),
  );
}

const dataCurta = (t: number) =>
  new Date(t).toLocaleString("ca-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function llistaEnviament(neg: boolean, img: boolean) {
  const parts = ["la descripció", neg && "el text negatiu", img && "la imatge"].filter(Boolean) as string[];
  const text = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(", ") + " i " + parts[parts.length - 1];
  return text + (parts.length === 1 ? " s'enviarà" : " s'enviaran");
}

const nomFitxer = (r: Registre) =>
  `fotograma-${new Date(r.data).toISOString().slice(0, 16).replace(/[:T]/g, "-")}.mp4`;

export default function Studio({ configurat }: { configurat: boolean }) {
  const [modelId, setModelId] = useState(MODELS[0].id);
  const model = modelPerId(modelId)!;
  const [prompt, setPrompt] = useState("");
  const [negatiu, setNegatiu] = useState("");
  const [format, setFormat] = useState<Format>("9:16");
  const [durada, setDurada] = useState(model.durades[0]);
  const [qualitat, setQualitat] = useState(model.qualitats[0].id);
  const [imatge, setImatge] = useState<File | null>(null);
  const [estat, setEstat] = useState<Estat>({ fase: "repos" });
  const [historial, setHistorial] = useState<Registre[]>([]);
  const [actual, setActual] = useState<Registre | null>(null);
  const [confirmaEsborrar, setConfirmaEsborrar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const ocupat = ["enviant", "cua", "generant", "baixant"].includes(estat.fase);

  // Ajusta les opcions quan canvia el model.
  useEffect(() => {
    if (!model.formats.includes(format)) setFormat(model.formats[0]);
    if (!model.durades.includes(durada)) setDurada(model.durades[0]);
    if (!model.qualitats.some((q) => q.id === qualitat)) setQualitat(model.qualitats[0].id);
    if (!model.imatge) setImatge(null);
  }, [model, format, durada, qualitat]);

  useEffect(() => {
    llistar().then((h) => {
      setHistorial(h);
      setActual((a) => a ?? h[0] ?? null);
    }).catch(() => {});
  }, []);

  const previewImatge = useMemo(() => (imatge ? URL.createObjectURL(imatge) : null), [imatge]);
  useEffect(() => () => { if (previewImatge) URL.revokeObjectURL(previewImatge); }, [previewImatge]);

  const urlActual = useMemo(() => (actual ? URL.createObjectURL(actual.video) : null), [actual]);
  useEffect(() => () => { if (urlActual) URL.revokeObjectURL(urlActual); }, [urlActual]);

  const falta = !configurat
    ? "No hi ha cap servei configurat."
    : !prompt.trim()
      ? "Escriu una descripció."
      : model.imatgeObligatoria && !imatge
        ? "Aquest model necessita una imatge."
        : null;

  async function generarVideo() {
    if (falta || ocupat) return;
    setEstat({ fase: "enviant" });
    try {
      const fd = new FormData();
      fd.set("model", model.id);
      fd.set("prompt", prompt.trim());
      if (model.negatiu) fd.set("negatiu", negatiu.trim());
      fd.set("format", format);
      fd.set("durada", String(durada));
      fd.set("qualitat", qualitat);
      if (imatge && model.imatge) fd.set("imatge", await prepararImatge(imatge, format), "imatge.jpg");

      const r = await fetch("/api/generar", { method: "POST", body: fd });
      if (!r.ok || !r.body) {
        const m = ((await r.json().catch(() => ({}))) as { missatge?: string }).missatge;
        throw new Error(m || `Error del servidor (${r.status})`);
      }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let urlVideo: string | null = null;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const linia = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!linia) continue;
          const ev = JSON.parse(linia) as Event;
          if (ev.tipus === "cua") setEstat({ fase: "cua", posicio: ev.posicio, espera: ev.espera });
          if (ev.tipus === "generant") setEstat({ fase: "generant", progres: ev.progres, text: ev.text });
          if (ev.tipus === "error") throw new Error(ev.missatge);
          if (ev.tipus === "fet") urlVideo = ev.url;
        }
      }
      if (!urlVideo) throw new Error("La connexió s'ha tallat abans d'acabar. Torna-ho a provar.");

      setEstat({ fase: "baixant" });
      const v = await fetch(`/api/fitxer?u=${encodeURIComponent(urlVideo)}`);
      if (!v.ok) throw new Error("El vídeo s'ha generat però no s'ha pogut baixar.");
      const registre: Registre = {
        id: crypto.randomUUID(),
        data: Date.now(),
        prompt: prompt.trim(),
        negatiu: model.negatiu ? negatiu.trim() : "",
        model: model.id,
        modelNom: model.nom,
        space: model.space,
        format,
        durada,
        qualitat: model.qualitats.find((q) => q.id === qualitat)?.nom || qualitat,
        ambImatge: !!(imatge && model.imatge),
        video: await v.blob(),
      };
      await desar(registre).catch(() => {});
      setHistorial((h) => [registre, ...h]);
      setActual(registre);
      setEstat({ fase: "repos" });
    } catch (e) {
      setEstat({
        fase: "error",
        missatge: e instanceof Error ? e.message : "Error desconegut",
      });
    }
  }

  async function treure(id: string) {
    await esborrar(id).catch(() => {});
    setHistorial((h) => h.filter((r) => r.id !== id));
    if (actual?.id === id) setActual(null);
  }

  async function treureTot() {
    await esborrarTot().catch(() => {});
    setHistorial([]);
    setActual(null);
    setConfirmaEsborrar(false);
  }

  async function sortir() {
    await fetch("/api/logout", { method: "POST" });
    location.reload();
  }

  const textEstat = (() => {
    switch (estat.fase) {
      case "enviant": return "Enviant a Hugging Face…";
      case "cua":
        return estat.posicio != null
          ? `A la cua: posició ${estat.posicio + 1}${estat.espera ? ` · uns ${Math.ceil(estat.espera)} s` : ""}`
          : "Esperant torn al servei…";
      case "generant":
        return estat.progres != null ? `Generant el vídeo… ${Math.round(estat.progres * 100)}%` : "Generant el vídeo…";
      case "baixant": return "Baixant el vídeo al teu ordinador…";
      default: return "";
    }
  })();

  return (
    <div className="app">
      <header className="cap">
        <p className="marca"><span className="marca__punt" /> Fotograma</p>
        <button className="enllac" onClick={sortir}>Sortir</button>
      </header>

      {!configurat && (
        <section className="avis avis--fort" role="status">
          <strong>Encara no hi ha cap servei de vídeo connectat.</strong> L&apos;app no generarà res fins que
          s&apos;afegeixi la clau gratuïta de Hugging Face (<code>HF_TOKEN</code>) a Vercel. Mira la secció
          «D&apos;on surten els vídeos» a baix.
        </section>
      )}

      <main className="graella">
        {/* ---------- Formulari ---------- */}
        <section className="panell" aria-labelledby="t-crear">
          <h2 id="t-crear">Crea un vídeo</h2>

          <div className="camp">
            <span className="etiqueta">Model</span>
            <div className="segments">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`segment ${m.id === modelId ? "actiu" : ""}`}
                  onClick={() => setModelId(m.id)}
                  disabled={ocupat}
                >
                  <b>{m.nom}</b>
                  <small>{m.descripcio}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="camp">
            <label className="etiqueta" htmlFor="prompt">Descripció del vídeo</label>
            <textarea
              id="prompt"
              rows={4}
              maxLength={1500}
              placeholder="Què ha de passar a l'escena? Qui hi surt, on, com es mou la càmera, quina llum…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <div className="exemples" aria-label="Exemples de descripció">
              {EXEMPLES.map((ex) => (
                <button
                  key={ex.titol}
                  type="button"
                  className="xip"
                  onClick={() => { setPrompt(ex.prompt); if (ex.negatiu) setNegatiu(ex.negatiu); }}
                >
                  {ex.titol}
                </button>
              ))}
            </div>
            <p className="ajuda">Toca un exemple per posar-lo al quadre i edita&apos;l com vulguis. Els models entenen millor l&apos;anglès, però el català també funciona.</p>
          </div>

          {model.negatiu && (
            <div className="camp">
              <label className="etiqueta" htmlFor="negatiu">Què NO vols veure <span className="opc">(opcional)</span></label>
              <input
                id="negatiu"
                maxLength={800}
                placeholder="borrós, deformat, text, marca d'aigua…"
                value={negatiu}
                onChange={(e) => setNegatiu(e.target.value)}
              />
            </div>
          )}

          {model.imatge && (
            <div className="camp">
              <span className="etiqueta">
                Imatge de referència {model.imatgeObligatoria ? <span className="obl">(obligatòria)</span> : <span className="opc">(opcional)</span>}
              </span>
              {previewImatge ? (
                <div className="imatge">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewImatge} alt="Imatge que s'animarà" />
                  <div>
                    <p className="ajuda">La imatge només és al teu navegador. No s&apos;enviarà fins que premis Generar. Es retallarà pel centre al format triat.</p>
                    <button type="button" className="enllac" onClick={() => { setImatge(null); if (fileRef.current) fileRef.current.value = ""; }}>Treure la imatge</button>
                  </div>
                </div>
              ) : (
                <label className="pujar">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setImatge(e.target.files?.[0] ?? null)}
                  />
                  <span>Tria una imatge (JPG, PNG o WEBP)</span>
                </label>
              )}
            </div>
          )}

          <div className="fila">
            <div className="camp">
              <span className="etiqueta">Format</span>
              <div className="pastilles">
                {FORMATS.filter((f) => model.formats.includes(f.id)).map((f) => (
                  <button key={f.id} type="button" className={`pastilla ${format === f.id ? "actiu" : ""}`} onClick={() => setFormat(f.id)}>
                    <i className={`forma forma--${f.id.replace(":", "-")}`} aria-hidden /> {f.nom}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="fila fila--2">
            <div className="camp">
              <span className="etiqueta">Durada</span>
              <div className="pastilles">
                {model.durades.map((d) => (
                  <button key={d} type="button" className={`pastilla ${durada === d ? "actiu" : ""}`} onClick={() => setDurada(d)}>{d} s</button>
                ))}
              </div>
            </div>
            <div className="camp">
              <span className="etiqueta">Qualitat</span>
              <div className="pastilles">
                {model.qualitats.map((q) => (
                  <button key={q.id} type="button" title={q.detall} className={`pastilla ${qualitat === q.id ? "actiu" : ""}`} onClick={() => setQualitat(q.id)}>{q.nom}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="enviament" role="note">
            <p>
              <strong>Què s&apos;enviarà:</strong> quan premis <em>Generar</em>,{" "}
              {llistaEnviament(model.negatiu && !!negatiu.trim(), !!(imatge && model.imatge))} a <strong>Hugging Face</strong> (Space{" "}
              <a href={`https://huggingface.co/spaces/${model.space}`} target="_blank" rel="noreferrer">{model.space}</a>).
              Abans d&apos;això no s&apos;envia res.
            </p>
            <p><strong>Cost:</strong> gratuït. Gasta minuts de GPU del teu compte gratuït de Hugging Face (uns 5 minuts al dia; cada vídeo en reserva uns 2). Temps aproximat: {model.temps}.</p>
          </div>

          <button className="boto boto--primari boto--gran" onClick={generarVideo} disabled={!!falta || ocupat}>
            {ocupat ? "Generant…" : "Generar vídeo"}
          </button>
          {falta && !ocupat && <p className="ajuda centre">{falta}</p>}

          {ocupat && (
            <div className="progres" role="status" aria-live="polite">
              <div className="progres__barra">
                <span style={estat.fase === "generant" && estat.progres != null ? { width: `${Math.max(4, estat.progres * 100)}%` } : undefined} className={estat.fase === "generant" && estat.progres != null ? "" : "indeterminat"} />
              </div>
              <p>{textEstat}</p>
              <p className="ajuda">No tanquis la pestanya. Pot trigar un o dos minuts.</p>
            </div>
          )}
          {estat.fase === "error" && (
            <div className="error-caixa" role="alert">
              <p>{estat.missatge}</p>
              <button className="enllac" onClick={() => setEstat({ fase: "repos" })}>D&apos;acord</button>
            </div>
          )}
        </section>

        {/* ---------- Previsualització ---------- */}
        <section className="panell panell--fosc" aria-labelledby="t-veure">
          <h2 id="t-veure">Previsualització</h2>
          {actual && urlActual ? (
            <div className="reproductor">
              <video key={actual.id} src={urlActual} controls loop playsInline autoPlay muted className={`v-${actual.format.replace(":", "-")}`} />
              <div className="reproductor__info">
                <p className="prompt-curt">{actual.prompt}</p>
                <p className="meta">
                  {actual.modelNom} · {actual.format} · {actual.durada} s · {actual.qualitat}
                  {actual.ambImatge ? " · a partir d'imatge" : ""} · {dataCurta(actual.data)}
                </p>
                <a className="boto" href={urlActual} download={nomFitxer(actual)}>Descarregar MP4</a>
              </div>
            </div>
          ) : (
            <div className="buit">
              <p>Aquí veuràs el vídeo quan estigui fet.</p>
              <p className="ajuda">No es mostra cap vídeo d&apos;exemple: només els que generis de veritat.</p>
            </div>
          )}
        </section>
      </main>

      {/* ---------- Historial ---------- */}
      <section className="panell historial" aria-labelledby="t-hist">
        <div className="historial__cap">
          <h2 id="t-hist">Historial <span className="opc">(només en aquest navegador)</span></h2>
          {historial.length > 0 && (
            confirmaEsborrar ? (
              <span className="confirma">
                Segur? S&apos;esborraran {historial.length} vídeos.
                <button className="boto boto--perill" onClick={treureTot}>Sí, esborra-ho tot</button>
                <button className="enllac" onClick={() => setConfirmaEsborrar(false)}>Cancel·la</button>
              </span>
            ) : (
              <button className="enllac" onClick={() => setConfirmaEsborrar(true)}>Esborrar l&apos;historial</button>
            )
          )}
        </div>
        {historial.length === 0 ? (
          <p className="ajuda">Encara no has creat cap vídeo.</p>
        ) : (
          <ul className="miniatures">
            {historial.map((r) => (
              <Miniatura key={r.id} r={r} actiu={actual?.id === r.id} onVeure={() => setActual(r)} onTreure={() => treure(r.id)} />
            ))}
          </ul>
        )}
      </section>

      {/* ---------- Informació del servei ---------- */}
      <section className="panell info" aria-labelledby="t-info">
        <h2 id="t-info">D&apos;on surten els vídeos</h2>
        <p>
          Aquesta app no fa els vídeos ella mateixa: els demana a <strong>models oberts publicats a Hugging Face</strong>{" "}
          (els «Spaces»), que funcionen amb GPU al núvol. Cada vídeo de l&apos;historial indica quin model i quin Space l&apos;ha fet.
        </p>
        <ul>
          {MODELS.map((m) => (
            <li key={m.id}>
              <strong>{m.nom}</strong>: Space <a href={`https://huggingface.co/spaces/${m.space}`} target="_blank" rel="noreferrer">{m.space}</a>.{" "}
              {m.text ? "Text a vídeo" : "Només imatge a vídeo"}{m.imatge && m.text ? " i imatge a vídeo" : ""}.
            </li>
          ))}
        </ul>
        <p>
          <strong>Té cost?</strong> No. Amb un compte gratuït de Hugging Face tens uns <strong>5 minuts de GPU al dia</strong>{" "}
          (es tornen a omplir 24 hores després del primer ús). Cada vídeo en gasta una part segons la durada i la qualitat.
          Quan s&apos;acaben, l&apos;app t&apos;ho dirà i caldrà esperar. No hi ha cap pagament ni targeta.
        </p>
        <p>
          <strong>Privacitat:</strong> el text i la imatge només s&apos;envien quan prems Generar, al Space indicat. Els vídeos
          es guarden al teu navegador; no es pugen a cap xarxa. La clau de Hugging Face és al servidor i el navegador no la veu mai.
        </p>
        <p>
          <strong>Límits honestos:</strong> la qualitat és bona però inferior a les eines de pagament. Els Spaces els mantenen
          altres persones i poden canviar o deixar de funcionar; si passa, l&apos;app mostrarà l&apos;error i podràs provar l&apos;altre model.
        </p>
      </section>
    </div>
  );
}

function Miniatura({ r, actiu, onVeure, onTreure }: { r: Registre; actiu: boolean; onVeure: () => void; onTreure: () => void }) {
  const url = useMemo(() => URL.createObjectURL(r.video), [r]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <li className={`mini ${actiu ? "actiu" : ""}`}>
      <button className="mini__veure" onClick={onVeure} aria-label={`Veure: ${r.prompt}`}>
        <video src={url} muted playsInline preload="metadata" />
      </button>
      <div className="mini__peu">
        <span title={r.prompt}>{r.prompt}</span>
        <small>{r.modelNom} · {dataCurta(r.data)}</small>
        <div className="mini__accions">
          <a href={url} download={nomFitxer(r)} className="enllac">Baixar</a>
          <button className="enllac" onClick={onTreure}>Esborrar</button>
        </div>
      </div>
    </li>
  );
}
