"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Photo, Room, Stay, VideoSet } from "@/lib/types";
import { photoUrl } from "@/lib/photo";
import { Img, reduced, useScrollVar } from "./motion";

/* ------------------------------------------------------------------ */
/* Vídeo intel·ligent: tria mida, només es carrega a prop de la pantalla
   i es pausa quan no es veu. Mai es carrega amb "menys moviment" o estalvi de dades. */
export function SmartVideo({ video, poster, className = "", eager }: { video: VideoSet; poster: Photo; className?: string; eager?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduced() || c?.saveData) return;
    const pick = () => (window.innerWidth * Math.min(2, window.devicePixelRatio || 1) > 1500 ? video.hd : video.sd);
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setSrc((s) => s ?? pick());
        vid.current?.play().catch(() => {});
      } else vid.current?.pause();
    }, { rootMargin: eager ? "0px" : "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [video, eager]);
  return (
    <div ref={box} className={`svideo ${className}`}>
      <Img photo={poster} eager={eager} className="svideo__poster" />
      {src ? (
        <video ref={vid} className={`svideo__el ${ready ? "is-ready" : ""}`} src={src} autoPlay muted loop playsInline preload="auto"
          onCanPlay={() => setReady(true)} aria-hidden />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reserva: la barra de la portada, les habitacions i el formulari parlen entre ells. */
type BookingPrefill = { in?: string; out?: string; guests?: string; room?: string };
const EVT = "vora:reserva";
export function prefillBooking(d: BookingPrefill) {
  window.dispatchEvent(new CustomEvent<BookingPrefill>(EVT, { detail: d }));
  document.getElementById("reserva")?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" });
}

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const addDays = (s: string, n: number) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
const nightsBetween = (a?: string, b?: string) => (a && b ? Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / 864e5) : 0);
const fmtDate = (s: string) => new Date(s + "T12:00:00").toLocaleDateString("ca", { weekday: "short", day: "numeric", month: "short" });
const euros = (p: string) => Number(p.replace(/[^\d,]/g, "").replace(",", "."));

function useToday() {
  const [t, setT] = useState("");
  useEffect(() => setT(iso(new Date())), []);
  return t;
}

export function BookingBar({ minNights }: { minNights: number }) {
  const today = useToday();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [g, setG] = useState("2");
  return (
    <form className="bbar" onSubmit={(e) => { e.preventDefault(); prefillBooking({ in: a, out: b, guests: g }); }}>
      <label className="bbar__f"><span>Arribada</span>
        <input type="date" min={today} value={a} onChange={(e) => { setA(e.target.value); if (!b || b <= e.target.value) setB(addDays(e.target.value, minNights)); }} />
      </label>
      <label className="bbar__f"><span>Sortida</span>
        <input type="date" min={a ? addDays(a, 1) : today} value={b} onChange={(e) => setB(e.target.value)} />
      </label>
      <label className="bbar__f bbar__f--small"><span>Persones</span>
        <select value={g} onChange={(e) => setG(e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
      </label>
      <button className="btn bbar__btn" type="submit">Consulta disponibilitat</button>
    </form>
  );
}

export function BookingForm({ whatsapp, name, stay }: { whatsapp: string; name: string; stay: Stay }) {
  const today = useToday();
  const [f, setF] = useState<BookingPrefill & { nom?: string; msg?: string }>({ guests: "2", room: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<BookingPrefill>).detail;
      setF((x) => ({ ...x, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) }));
      setFlash(true);
      setTimeout(() => setFlash(false), 1200);
      setTimeout(() => (formRef.current?.querySelector("input[name=nom]") as HTMLInputElement | null)?.focus({ preventScroll: true }), 700);
    };
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  const n = nightsBetween(f.in, f.out);
  const whole = f.room === "casa";
  const room = stay.rooms.find((r) => r.name === f.room);
  const perNight = whole && stay.wholeHouse ? euros(stay.wholeHouse.price) : room ? euros(room.price) : 0;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <form ref={formRef} className={`form bform ${flash ? "is-flash" : ""}`} noValidate onSubmit={(e) => {
      e.preventDefault();
      const er: Record<string, string> = {};
      if (!f.nom?.trim()) er.nom = "Escriu el teu nom.";
      if (!f.in) er.in = "Tria el dia que arribes.";
      if (!f.out || n < 1) er.out = "La sortida ha de ser després de l'arribada.";
      setErr(er);
      if (Object.keys(er).length) return;
      const lloc = whole ? "la casa sencera" : room ? `l'habitació ${room.name}` : "una habitació";
      const text = `Hola ${name}, sóc ${f.nom!.trim()}. Voldria reservar ${lloc} del ${fmtDate(f.in!)} al ${fmtDate(f.out!)} (${n} nit${n > 1 ? "s" : ""}) per a ${f.guests} persona${f.guests === "1" ? "" : "s"}.${f.msg?.trim() ? ` ${f.msg.trim()}` : ""} Hi ha disponibilitat?`;
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }}>
      <label className="field"><span>Arribada</span>
        <input type="date" name="in" min={today} value={f.in ?? ""} aria-invalid={!!err.in}
          onChange={(e) => setF((x) => ({ ...x, in: e.target.value, out: !x.out || x.out <= e.target.value ? addDays(e.target.value, stay.minNights) : x.out }))} />
        {err.in ? <em>{err.in}</em> : null}
      </label>
      <label className="field"><span>Sortida</span>
        <input type="date" name="out" min={f.in ? addDays(f.in, 1) : today} value={f.out ?? ""} onChange={set("out")} aria-invalid={!!err.out} />
        {err.out ? <em>{err.out}</em> : null}
      </label>
      <label className="field"><span>Persones</span>
        <select name="guests" value={f.guests} onChange={set("guests")}>{Array.from({ length: 12 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
      </label>
      <label className="field"><span>Allotjament</span>
        <select name="room" value={f.room} onChange={set("room")}>
          <option value="">Qualsevol habitació</option>
          {stay.rooms.map((r) => <option key={r.name} value={r.name}>{r.name} · {r.guests} pers. · {r.price}/nit</option>)}
          {stay.wholeHouse ? <option value="casa">Tota la casa · {stay.wholeHouse.guests} pers. · {stay.wholeHouse.price}/nit</option> : null}
        </select>
      </label>
      <label className="field field--full"><span>Nom</span>
        <input name="nom" autoComplete="name" value={f.nom ?? ""} onChange={set("nom")} aria-invalid={!!err.nom} />
        {err.nom ? <em>{err.nom}</em> : null}
      </label>
      <label className="field field--full"><span>Alguna cosa més? <small>(opcional)</small></span>
        <textarea name="msg" rows={3} value={f.msg ?? ""} onChange={set("msg")} placeholder="Venim amb un gos petit, celebrem un aniversari..." />
      </label>
      <div className="field--full bform__sum" aria-live="polite">
        {n > 0 ? (
          <>
            <span><strong>{n} nit{n > 1 ? "s" : ""}</strong> · {fmtDate(f.in!)} → {fmtDate(f.out!)}</span>
            {perNight ? <span className="bform__total display">{(perNight * n).toLocaleString("ca")} €</span> : <span className="muted">Tria allotjament per veure el preu</span>}
            {n < stay.minNights ? <small className="bform__warn">Els caps de setmana l&apos;estada mínima és de {stay.minNights} nits.</small> : null}
          </>
        ) : <span className="muted">Tria les dates i et calculem el preu aproximat.</span>}
      </div>
      <div className="field--full form__foot">
        <button className="btn" type="submit">Demana disponibilitat per WhatsApp</button>
        <p className="muted">S&apos;obrirà WhatsApp amb la petició escrita. Aquesta web no guarda les teves dades.</p>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Portades */
function SplitTitle({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i}><span className="sword"><span style={{ ["--i" as string]: i }}>{w}</span></span>{" "}</span>
      ))}
    </>
  );
}

export function CinemaHero({ kind, headline, fact, intro, hero, video, minNights, stats }: {
  kind: "cinema" | "window" | "arch"; headline: string; fact: string; intro: string; hero: Photo; video: VideoSet; minNights: number; stats?: string;
}) {
  const ref = useScrollVar<HTMLElement>("through");
  if (kind === "arch")
    return (
      <section id="inici" className="rhero rhero--arch">
        <div className="wrap rhero--arch__grid">
          <div className="rhero__text">
            <p className="eyebrow rhero__fact">{fact}</p>
            <h1 className="display rhero__title"><SplitTitle text={headline} /></h1>
            <p className="lead rhero__lead">{intro}</p>
            <BookingBar minNights={minNights} />
          </div>
          <div className="rhero--arch__media">
            <SmartVideo video={video} poster={hero} eager className="arch" />
            {stats ? <p className="rhero__badge">{stats}</p> : null}
          </div>
        </div>
      </section>
    );
  return (
    <section ref={ref} id="inici" className={`rhero rhero--${kind}`}>
      <div className="rhero__sticky">
        {kind === "window" ? <p className="display rhero__pre" aria-hidden><SplitTitle text={headline} /></p> : null}
        <div className="rhero__media">
          <SmartVideo video={video} poster={hero} eager />
          <div className="rhero__shade" />
        </div>
        <div className="wrap rhero__inner">
          <p className="eyebrow rhero__fact">{fact}</p>
          <h1 className="display rhero__title"><SplitTitle text={headline} /></h1>
          <p className="lead rhero__lead">{intro}</p>
          <BookingBar minNights={minNights} />
        </div>
        <p className="rhero__scroll" aria-hidden><span />Baixa</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Xifres que compten quan apareixen */
export function Counters({ stats }: { stats: Stay["stats"] }) {
  const ref = useRef<HTMLUListElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    setK(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => { const x = Math.min(1, (t - t0) / 1800); setK(1 - Math.pow(1 - x, 4)); if (x < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return (
    <ul ref={ref} className="counters">
      {stats.map((s) => (
        <li key={s.label}>
          <span className="counters__n display">{Math.round(s.value * k)}{s.suffix ?? ""}</span>
          <span className="counters__l">{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Habitacions: targetes que s'apilen mentre baixes */
function RoomCard({ r, i, total }: { r: Room; i: number; total: number }) {
  const [ph, setPh] = useState(0);
  return (
    <li className="room" style={{ ["--i" as string]: i, ["--n" as string]: total }}>
      <div className="room__card">
        <div className="room__media" onMouseEnter={() => r.photos[1] && setPh(1)} onMouseLeave={() => setPh(0)}>
          {r.photos.map((p, k) => <Img key={p.src} photo={p} sizes="(min-width: 900px) 55vw, 100vw" className={k === ph ? "is-on" : ""} />)}
          {r.photos.length > 1 ? (
            <div className="room__dots">
              {r.photos.map((p, k) => <button key={p.src} type="button" aria-label={`Foto ${k + 1} de ${r.name}`} aria-pressed={k === ph} onClick={() => setPh(k)} />)}
            </div>
          ) : null}
        </div>
        <div className="room__body">
          <p className="room__num">{String(i + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</p>
          <h3 className="display room__name">{r.name}</h3>
          <p className="muted">{r.text}</p>
          <ul className="room__meta">
            <li>{r.guests} persones</li>
            <li>{r.beds}</li>
            {r.size ? <li>{r.size}</li> : null}
          </ul>
          <ul className="room__feat">{r.features.map((x) => <li key={x}>{x}</li>)}</ul>
          <div className="room__foot">
            <p><span className="display room__price">{r.price}</span> <span className="muted">/ nit amb esmorzar</span></p>
            <button type="button" className="btn" onClick={() => prefillBooking({ room: r.name, guests: String(Math.min(2, r.guests)) })}>Reserva-la</button>
          </div>
        </div>
      </div>
    </li>
  );
}

export function Rooms({ rooms }: { rooms: Room[] }) {
  return <ol className="rooms">{rooms.map((r, i) => <RoomCard key={r.name} r={r} i={i} total={rooms.length} />)}</ol>;
}

/* ------------------------------------------------------------------ */
/* Moment: una paraula gegant retallada sobre el vídeo que s'obre en baixar */
export function KnockoutVideo({ video, poster, word, title, text, dark }: { video: VideoSet; poster: Photo; word: string; title: string; text: string; dark?: boolean }) {
  const [p, setP] = useState(0);
  const onP = useCallback((x: number) => setP(x), []);
  const ref = useScrollVar<HTMLElement>("through", onP);
  const z = useMemo(() => 1 + Math.pow(Math.max(0, p - 0.12) / 0.88, 2.6) * 38, [p]);
  return (
    <section ref={ref} className={`knock ${dark ? "knock--dark" : ""}`} aria-label={title}>
      <div className="knock__sticky">
        <SmartVideo video={video} poster={poster} className="knock__video" />
        <div className="knock__mask" style={{ opacity: p > 0.82 ? Math.max(0, 1 - (p - 0.82) / 0.1) : 1 }} aria-hidden>
          <span className="display" style={{ transform: `scale(${z})` }}>{word}</span>
        </div>
        <div className="knock__caption wrap" style={{ opacity: Math.max(0, Math.min(1, (p - 0.78) / 0.12)), transform: `translateY(${Math.max(0, 1 - (p - 0.78) / 0.12) * 30}px)` }}>
          <h2 className="display h2">{title}</h2>
          <p className="lead">{text}</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* A prop: llista amb una foto que segueix el punter (ordinador) */
export function Nearby({ items }: { items: Stay["nearby"] }) {
  const [on, setOn] = useState<number | null>(null);
  const fl = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0 });
  useEffect(() => () => cancelAnimationFrame(pos.current.raf), []);
  const move = (e: React.MouseEvent) => {
    const P = pos.current;
    P.tx = e.clientX; P.ty = e.clientY;
    if (P.raf) return;
    const tick = () => {
      P.x += (P.tx - P.x) * 0.16; P.y += (P.ty - P.y) * 0.16;
      if (fl.current) fl.current.style.transform = `translate(${P.x}px, ${P.y}px) translate(-50%, -50%) rotate(${(P.tx - P.x) * 0.04}deg)`;
      P.raf = Math.abs(P.tx - P.x) + Math.abs(P.ty - P.y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    P.raf = requestAnimationFrame(tick);
  };
  return (
    <div className="near" onMouseMove={move} onMouseLeave={() => setOn(null)}>
      <ol className="near__list">
        {items.map((it, i) => (
          <li key={it.name} className={`near__item rv ${on === i ? "is-on" : ""}`} onMouseEnter={() => setOn(i)} style={{ ["--d" as string]: `${i * 70}ms` }}>
            <div className="near__mob frame"><Img photo={it.photo} sizes="100vw" /></div>
            <span className="near__dist">{it.distance}</span>
            <h3 className="display near__name">{it.name}</h3>
            <p className="muted near__text">{it.text}</p>
          </li>
        ))}
      </ol>
      <div ref={fl} className={`near__float ${on !== null ? "is-on" : ""}`} aria-hidden>
        {items.map((it, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={it.photo.src} src={photoUrl(it.photo.src, 700)} alt="" className={on === i ? "is-on" : ""} loading="lazy" />
        ))}
      </div>
    </div>
  );
}

/* Barra fina de progrés de lectura */
export function Progress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const h = document.documentElement.scrollHeight - window.innerHeight;
        ref.current?.style.setProperty("--p", String(h > 0 ? window.scrollY / h : 0));
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className="progress" aria-hidden />;
}
