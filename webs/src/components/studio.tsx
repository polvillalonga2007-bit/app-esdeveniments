"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Photo, Project, Studio } from "@/lib/types";
import { Img, reduced, useScrollVar } from "./motion";
import { SmartVideo } from "./rural";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

const two = (n: number) => String(n).padStart(2, "0");

function Split({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <Fragment key={i}><span className="sword"><span style={{ ["--i" as string]: i }}>{w}</span></span>{" "}</Fragment>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Portada: model 3D que es dibuixa en línies i s'omple de volum en baixar */
export function StudioHero({ kind, s, headline, fact, intro, poster }: {
  kind: "plan" | "monolith" | "cinema"; s: Studio; headline: string; fact: string; intro: string; poster: Photo;
}) {
  const p = useRef(0);
  const [pct, setPct] = useState(0);
  const onP = useCallback((x: number) => { p.current = x; setPct(Math.round(x * 100)); }, []);
  const ref = useScrollVar<HTMLElement>("through", onP);
  const getP = useCallback(() => p.current, []);
  const [clock, setClock] = useState("");
  useEffect(() => {
    const u = () => setClock(new Date().toLocaleTimeString("ca-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Madrid" }));
    u();
    const t = setInterval(u, 1000);
    return () => clearInterval(t);
  }, []);
  const feed = s.field === "constructora" ? "Obra en directe" : s.field === "enginyeria" ? "Simulació" : "Render";
  return (
    <section ref={ref} id="inici" className={`shero shero--${kind}`}>
      <div className="shero__sticky">
        <div className="shero__video">
          <SmartVideo video={s.videos.hero} poster={poster} eager />
          <div className="shero__shade" />
          {kind === "plan" ? <p className="shero__rec mono"><i /> {feed} · {clock}</p> : null}
        </div>
        <div className="shero__grid" aria-hidden />
        <div className="shero__stage">
          <Scene3D kind={s.scene} getP={getP} className="shero__canvas" />
        </div>
        <div className="wrap shero__inner">
          <p className="eyebrow shero__fact mono">{fact}</p>
          <h1 className="display shero__title"><Split text={headline} /></h1>
          <p className="lead shero__lead">{intro}</p>
          <div className="actions shero__actions">
            <a className="btn" href="#encarrec">Explica&apos;ns el projecte</a>
            <a className="btn btn--ghost" href="#projectes">Veure projectes</a>
          </div>
        </div>
        <div className="shero__hud mono" aria-hidden>
          <span className="shero__hud-tl">{s.coords}</span>
          <span className="shero__hud-tr">E 1:{pct > 66 ? 50 : pct > 33 ? 100 : 200}</span>
          <span className="shero__hud-br">
            <b>{s.verb}</b> {two(Math.min(99, pct))}%
            <em><i style={{ transform: `scaleX(${pct / 100})` }} /></em>
          </span>
          <span className="shero__hud-bl">Baixa per {s.field === "enginyeria" ? "posar-ho en marxa" : "construir-lo"} ↓</span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Clients en cinta */
export function Clients({ names, label }: { names: string[]; label: string }) {
  const row = [...names, ...names];
  return (
    <section className="sclients" aria-label={label}>
      <p className="mono sclients__label">{label}</p>
      <div className="sclients__track">
        {row.map((n, i) => <span key={i} className="display" aria-hidden={i >= names.length}>{n}<i>✦</i></span>)}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Reel: el vídeo surt d'un requadre de plànol amb cotes i s'obre a tota la pantalla */
export function Reel({ s, poster }: { s: Studio; poster: Photo }) {
  const ref = useScrollVar<HTMLElement>("through");
  return (
    <section ref={ref} className="sreel" aria-label={s.reel.kicker}>
      <div className="sreel__sticky">
        <div className="wrap sreel__head">
          <p className="eyebrow mono">{s.reel.kicker}</p>
          <h2 className="display h2">{s.reel.title}</h2>
        </div>
        <div className="sreel__frame">
          <SmartVideo video={s.videos.reel} poster={poster} />
          <div className="sreel__shade" />
          <p className="sreel__text">{s.reel.text}</p>
        </div>
        <svg className="sreel__dims" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path pathLength={1} d="M14 12 H86 M14 10 V14 M86 10 V14 M10 18 V82 M8 18 H12 M8 82 H12" />
        </svg>
        <p className="sreel__cote sreel__cote--w mono" aria-hidden>12,40 m</p>
        <p className="sreel__cote sreel__cote--h mono" aria-hidden>7,20 m</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Projectes: pista horitzontal fixada; el vídeo es reprodueix en passar-hi el punter */
function ProjectCard({ pr, i, total }: { pr: Project; i: number; total: number }) {
  const vid = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const on = () => {
    if (!pr.video || reduced()) return;
    setSrc((x) => x ?? (window.innerWidth > 1400 ? pr.video!.hd : pr.video!.sd));
    requestAnimationFrame(() => vid.current?.play().catch(() => {}));
  };
  const off = () => vid.current?.pause();
  return (
    <article className="sproj" onPointerEnter={on} onPointerLeave={off} onFocus={on} onBlur={off}>
      <div className="sproj__media">
        <Img photo={pr.photo} sizes="(min-width: 900px) 46vw, 86vw" />
        {src ? <video ref={vid} src={src} muted loop playsInline preload="auto" className="sproj__video" onPlaying={(e) => e.currentTarget.classList.add("is-on")} aria-hidden /> : null}
        {pr.video ? <span className="sproj__play mono" aria-hidden>▶ Vídeo</span> : null}
        <span className="sproj__metric display">{pr.metric}</span>
      </div>
      <div className="sproj__body">
        <p className="mono sproj__meta"><span>{two(i + 1)} / {two(total)}</span><span>{pr.kind}</span><span>{pr.place} · {pr.year}</span></p>
        <h3 className="display sproj__name">{pr.name}</h3>
        <p className="muted">{pr.text}</p>
      </div>
    </article>
  );
}

export function Projects({ items, title, kicker }: { items: Project[]; title: string; kicker: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const [view, setView] = useState<"track" | "index">("track");
  const ref = useScrollVar<HTMLElement>("through");
  useEffect(() => {
    const m = () => { if (track.current) setDist(window.innerWidth > 760 ? Math.max(0, track.current.scrollWidth - window.innerWidth) : 0); };
    m();
    window.addEventListener("resize", m);
    return () => window.removeEventListener("resize", m);
  }, [view]);
  const pinned = view === "track" && dist > 0;
  return (
    <section ref={ref} id="projectes" className={`sprojects sprojects--${view}`} style={{ ["--dist" as string]: `${dist}px`, height: pinned ? `calc(100vh + ${dist}px)` : undefined }} aria-label={title}>
      <div className="sprojects__sticky">
        <div className="wrap sprojects__head">
          <div>
            <p className="eyebrow mono">{kicker}</p>
            <h2 className="display h2">{title}</h2>
          </div>
          <div className="sprojects__tools">
            <div className="sprojects__switch mono" role="group" aria-label="Com vols veure els projectes">
              <button type="button" aria-pressed={view === "track"} onClick={() => setView("track")}>Galeria</button>
              <button type="button" aria-pressed={view === "index"} onClick={() => setView("index")}>Índex</button>
            </div>
            {view === "track" ? <p className="mono sprojects__count" aria-hidden><span className="sprojects__bar"><i /></span>{two(items.length)} obres</p> : null}
          </div>
        </div>
        {view === "track" ? (
          <div ref={track} className="sprojects__track">
            {items.map((pr, i) => <ProjectCard key={pr.name} pr={pr} i={i} total={items.length} />)}
          </div>
        ) : <ProjectIndex items={items} />}
      </div>
    </section>
  );
}

/** Índex de projectes: taula amb filtres i una foto que segueix el punter */
function ProjectIndex({ items }: { items: Project[] }) {
  const kinds = ["Tots", ...Array.from(new Set(items.map((p) => p.kind.split(" · ")[0])))];
  const [k, setK] = useState("Tots");
  const [on, setOn] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const shown = items.filter((p) => k === "Tots" || p.kind.startsWith(k));
  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el) return;
    const r = el.parentElement!.getBoundingClientRect();
    el.style.transform = `translate3d(${e.clientX - r.left + 24}px, ${e.clientY - r.top}px, 0) translateY(-50%)`;
  };
  return (
    <div className="wrap sindex" onPointerMove={move} onPointerLeave={() => setOn(-1)}>
      <div className="sindex__filters mono" role="group" aria-label="Filtra per tipus">
        {kinds.map((x) => (
          <button key={x} type="button" aria-pressed={x === k} onClick={() => setK(x)}>
            {x} <sup>{x === "Tots" ? items.length : items.filter((p) => p.kind.startsWith(x)).length}</sup>
          </button>
        ))}
      </div>
      <ol className="sindex__list">
        <li className="sindex__row sindex__row--head mono" aria-hidden><span>#</span><span>Projecte</span><span>Lloc</span><span>Tipus</span><span>Any</span><span>Xifra</span></li>
        {shown.map((p) => {
          const i = items.indexOf(p);
          return (
            <li key={p.name} className={`sindex__row ${on === i ? "is-on" : ""}`} onPointerEnter={() => setOn(i)}>
              <span className="mono">{two(i + 1)}</span>
              <span className="display sindex__name">{p.name}</span>
              <span className="muted">{p.place}</span>
              <span className="muted">{p.kind}</span>
              <span className="mono">{p.year}</span>
              <span className="display sindex__metric">{p.metric}</span>
            </li>
          );
        })}
      </ol>
      <div ref={box} className={`sindex__float ${on >= 0 ? "is-on" : ""}`} aria-hidden>
        {items.map((p, i) => <Img key={p.photo.src} photo={p.photo} sizes="420px" className={i === on ? "is-on" : ""} />)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Comparador: arrossega per passar del plànol a l'obra acabada */
export function Compare({ photo, before, after, title, kicker }: { photo: Photo; before: string; after: string; title: string; kicker: string }) {
  const [x, setX] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const set = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setX(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  useEffect(() => {
    // Una passada suau en entrar a la vista, per ensenyar que es pot arrossegar
    const el = box.current;
    if (!el || reduced()) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (t: number) => {
        if (drag.current) return;
        const k = Math.min(1, (t - t0) / 2200);
        setX(50 + Math.sin(k * Math.PI * 2) * 28 * (1 - k));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section className="section scompare" aria-label={title}>
      <div className="wrap">
        <div className="section__head rv">
          <p className="eyebrow mono">{kicker}</p>
          <h2 className="display h2">{title}</h2>
        </div>
        <div ref={box} className="scompare__box" style={{ ["--x" as string]: `${x}%` }}
          onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); set(e.clientX); }}
          onPointerMove={(e) => { if (drag.current) set(e.clientX); }}
          onPointerUp={() => { drag.current = false; }}>
          <div className="scompare__after"><Img photo={photo} sizes="(min-width: 1240px) 1240px, 100vw" /></div>
          <div className="scompare__before" aria-hidden>
            <Img photo={photo} sizes="(min-width: 1240px) 1240px, 100vw" />
            <div className="scompare__grid" />
          </div>
          <span className="scompare__tag scompare__tag--l mono">{before}</span>
          <span className="scompare__tag scompare__tag--r mono">{after}</span>
          <div className="scompare__handle"><span aria-hidden>◂ ▸</span></div>
          <input className="scompare__range" type="range" min={0} max={100} value={Math.round(x)} onChange={(e) => setX(Number(e.target.value))} aria-label={`${before} o ${after}`} />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pantalla de càrrega: comptador i cortina, només la primera visita de la sessió */
export function Loader({ name, verb }: { name: string; verb: string }) {
  const [n, setN] = useState(0);
  const [state, setState] = useState<"on" | "out" | "off">("on");
  useEffect(() => {
    if (reduced() || sessionStorage.getItem("vora-loader")) { setState("off"); return; }
    sessionStorage.setItem("vora-loader", "1");
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1500);
      setN(Math.round((1 - Math.pow(1 - k, 3)) * 100));
      if (k < 1) raf = requestAnimationFrame(step);
      else { setState("out"); setTimeout(() => setState("off"), 900); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  if (state === "off") return null;
  return (
    <div className={`sloader ${state === "out" ? "is-out" : ""}`} aria-hidden>
      <div className="sloader__lines"><i /><i /><i /><i /></div>
      <p className="display sloader__name">{name}</p>
      <p className="mono sloader__n"><span>{verb}</span>{String(n).padStart(3, "0")}%</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cursor propi a l'ordinador: un punt que creix i diu "Veure" sobre els projectes */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || reduced()) return;
    const el = ref.current!;
    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const t = e.target as HTMLElement;
      el.classList.toggle("is-big", !!t.closest(".sproj, .sindex__row"));
      el.classList.toggle("is-link", !!t.closest("a, button, label, input, select, textarea"));
      el.classList.add("is-on");
    };
    const tick = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; raf = requestAnimationFrame(tick); };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className="scursor" aria-hidden><span className="mono">Veure</span></div>;
}

/* ------------------------------------------------------------------ */
/* Peu amb el nom gegant que apareix lletra a lletra */
export function BigName({ name, phone, email }: { name: string; phone: string; email?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section ref={ref} className="sbig" aria-label="Contacte">
      <div className="wrap sbig__top">
        <a className="display sbig__cta link" href="#encarrec">Parlem del teu projecte →</a>
        <p className="mono sbig__contact"><a className="link" href={`tel:${phone.replace(/\s/g, "")}`}>{phone}</a>{email ? <> · <a className="link" href={`mailto:${email}`}>{email}</a></> : null}</p>
      </div>
      <p className="display sbig__name" aria-hidden style={{ ["--len" as string]: name.length }}>
        {name.split("").map((c, i) => <span key={i} style={{ ["--i" as string]: i, ["--n" as string]: name.length }}>{c === " " ? "\u00a0" : c}</span>)}
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Disciplines: llista amb foto que segueix el punter */
export function Disciplines({ items }: { items: Studio["disciplines"] }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(-1);
  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el) return;
    const r = el.parentElement!.getBoundingClientRect();
    el.style.transform = `translate3d(${e.clientX - r.left}px, ${e.clientY - r.top}px, 0) translate(-50%, -50%)`;
  };
  return (
    <div className="sdisc" onPointerMove={move} onPointerLeave={() => setOn(-1)}>
      <ol>
        {items.map((d, i) => (
          <li key={d.name} className={`sdisc__row rv ${on === i ? "is-on" : ""}`} onPointerEnter={() => setOn(i)}>
            <span className="mono sdisc__n">{two(i + 1)}</span>
            <h3 className="display sdisc__name">{d.name}</h3>
            <p className="muted sdisc__text">{d.text}</p>
            <ul className="sdisc__tags mono">{d.tags.map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="sdisc__thumb"><Img photo={d.photo} sizes="80vw" /></div>
          </li>
        ))}
      </ol>
      <div ref={box} className={`sdisc__float ${on >= 0 ? "is-on" : ""}`} aria-hidden>
        {items.map((d, i) => <Img key={d.photo.src} photo={d.photo} sizes="360px" className={i === on ? "is-on" : ""} />)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Procés: línia que es dibuixa i fases que s'encenen */
export function Process({ steps, title }: { steps: Studio["process"]; title: string }) {
  const [active, setActive] = useState(-1);
  const ref = useScrollVar<HTMLElement>("through", (p) => setActive(Math.floor(p * steps.length * 1.1) - 1));
  return (
    <section ref={ref} className="sproc" aria-label={title}>
      <div className="sproc__sticky wrap">
        <div className="sproc__head">
          <p className="eyebrow mono">Com treballem</p>
          <h2 className="display h2">{title}</h2>
        </div>
        <ol className="sproc__list" style={{ ["--n" as string]: steps.length }}>
          <span className="sproc__line" aria-hidden><i /></span>
          {steps.map((st, i) => (
            <li key={st.title} className={i <= active ? "is-on" : ""}>
              <span className="sproc__dot mono">{two(i + 1)}</span>
              <h3 className="display">{st.title}</h3>
              <p className="muted">{st.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Formulari d'encàrrec: obre WhatsApp amb el missatge escrit */
export function Brief({ whatsapp, name, s }: { whatsapp: string; name: string; s: Studio }) {
  const [type, setType] = useState(s.brief.types[0]);
  const [budget, setBudget] = useState(s.brief.budgets[1] ?? s.brief.budgets[0]);
  const [size, setSize] = useState(180);
  const unit = s.field === "enginyeria" ? null : "m²";
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const lines = [
      `Hola ${name}, us escric des de la web.`,
      `Projecte: ${type}`,
      unit ? `Superfície aproximada: ${size} ${unit}` : null,
      `Pressupost: ${budget}`,
      f.get("when") ? `Quan: ${f.get("when")}` : null,
      f.get("where") ? `On: ${f.get("where")}` : null,
      f.get("msg") ? `\n${f.get("msg")}` : null,
      f.get("who") ? `\n${f.get("who")}` : null,
    ].filter(Boolean);
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
  };
  return (
    <form className="sbrief" onSubmit={send}>
      <fieldset>
        <legend className="mono">01 · Què necessites?</legend>
        <div className="sbrief__chips">
          {s.brief.types.map((t) => (
            <label key={t} className={t === type ? "is-on" : ""}><input type="radio" name="type" value={t} checked={t === type} onChange={() => setType(t)} />{t}</label>
          ))}
        </div>
      </fieldset>
      {unit ? (
        <fieldset>
          <legend className="mono">02 · Superfície aproximada</legend>
          <div className="sbrief__range">
            <input type="range" min={40} max={2000} step={10} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="Superfície en metres quadrats" />
            <output className="display">{size.toLocaleString("ca")} {unit}</output>
          </div>
        </fieldset>
      ) : null}
      <fieldset>
        <legend className="mono">{unit ? "03" : "02"} · Pressupost orientatiu</legend>
        <div className="sbrief__chips">
          {s.brief.budgets.map((t) => (
            <label key={t} className={t === budget ? "is-on" : ""}><input type="radio" name="budget" value={t} checked={t === budget} onChange={() => setBudget(t)} />{t}</label>
          ))}
        </div>
      </fieldset>
      <div className="sbrief__grid">
        <label><span className="mono">Quan voldries començar?</span>
          <select name="when" defaultValue="En els propers 6 mesos">
            <option>Com més aviat millor</option><option>En els propers 6 mesos</option><option>D&apos;aquí a un any</option><option>Només m&apos;informo</option>
          </select>
        </label>
        <label><span className="mono">Població</span><input name="where" placeholder="Manresa" /></label>
        <label className="sbrief__wide"><span className="mono">Explica&apos;ns-ho breument</span><textarea name="msg" rows={3} placeholder="Tinc un solar de 400 m² i voldria..." /></label>
        <label className="sbrief__wide"><span className="mono">Nom i telèfon</span><input name="who" required placeholder="Marta · 600 00 00 00" /></label>
      </div>
      <div className="sbrief__foot">
        <button className="btn" type="submit">Envia per WhatsApp</button>
        <p className="muted">S&apos;obrirà WhatsApp amb el missatge escrit. Aquesta web no guarda les teves dades.</p>
      </div>
    </form>
  );
}
