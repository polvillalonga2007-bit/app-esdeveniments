import type { Business, Variant } from "@/lib/types";
import { themeStyle } from "@/lib/themes";
import { Faq, Footer, MobileBar, Notice, Reviews, Team, Visit } from "./Site";
import { Header, Reveals } from "./motion";
import { Counters, Progress } from "./rural";
import { BigName, Brief, Clients, Compare, Cursor, Disciplines, Loader, Process, Projects, Reel, StudioHero } from "./studio";

const heroKinds = ["plan", "monolith", "cinema"] as const;

const copy = {
  arquitectura: {
    clients: "Hi han confiat", projects: "Obres que ja es poden visitar", disc: "Del primer esbós a la llicència i la direcció d'obra",
    process: "Quatre fases, un sol interlocutor", compare: "Del plànol a l'obra", brief: "Explica'ns què vols construir",
  },
  constructora: {
    clients: "Treballem amb", projects: "Obra feta, a temps i dins del pressupost", disc: "Tot el que fem amb equip propi",
    process: "Una obra ordenada, de la primera visita a les claus", compare: "Projecte i obra", brief: "Demana'ns un pressupost tancat",
  },
  enginyeria: {
    clients: "Indústries que hi confien", projects: "Projectes que ja funcionen", disc: "Enginyeria que es pot fabricar",
    process: "De la idea al prototip que funciona", compare: "Model i realitat", brief: "Explica'ns el repte tècnic",
  },
} as const;

/** Plantilla per a estudis d'arquitectura, constructores i enginyeries.
 *  Portada amb un model 3D (WebGL) que es dibuixa en línies i s'omple de volum en baixar,
 *  vídeo de fons, projectes en pista horitzontal, reel que s'obre des d'un plànol i formulari d'encàrrec. */
export default function StudioSite({ b, v, base }: { b: Business; v: Variant; base: string }) {
  const s = b.studio!;
  const kind = heroKinds[v.layout] ?? "plan";
  const c = copy[s.field];
  const projects = <Projects key="p" items={s.projects} title={c.projects} kicker="Projectes" />;
  const disciplines = (
    <section key="d" id="serveis" className="section sdisciplines">
      <div className="wrap">
        <div className="section__head rv">
          <p className="eyebrow mono">Serveis</p>
          <h2 className="display h2">{c.disc}</h2>
        </div>
        <Disciplines items={s.disciplines} />
      </div>
    </section>
  );
  const order = v.layout === 1 ? [disciplines, projects] : [projects, disciplines];
  return (
    <div className={`site site--projectes studio--${kind} field--${s.field}`} style={themeStyle("projectes", v)} data-sector="projectes">
      <a href="#projectes" className="skip">Salta al contingut</a>
      <Loader name={b.name} verb={s.verb} />
      <Cursor />
      <Progress />
      {b.demo ? <div className="ribbon">Demo de Vora Digital · no és una web real</div> : null}
      <Header name={b.name} phone={b.phone} light={kind === "cinema"} cta={{ href: "#encarrec", label: "Pressupost" }}
        links={[{ href: "#projectes", label: "Projectes" }, { href: "#serveis", label: "Serveis" }, { href: "#estudi", label: s.field === "constructora" ? "L'empresa" : "L'estudi" }]} />
      <main>
        <StudioHero kind={kind} s={s} headline={b.headline} fact={b.fact} intro={b.intro} poster={b.photos.hero} />
        <Notice b={b} />
        <Clients names={s.clients} label={c.clients} />
        <section id="estudi" className="section sintro">
          <div className="wrap">
            <p className="eyebrow mono rv">{s.field === "constructora" ? "L'empresa" : "L'estudi"}</p>
            <p className="display sintro__statement rv">{b.statement}</p>
            <Counters stats={s.stats} />
            {s.certifications?.length ? (
              <ul className="sintro__certs mono">{s.certifications.map((x) => <li key={x}>{x}</li>)}</ul>
            ) : null}
          </div>
        </section>
        {order}
        <Reel s={s} poster={b.photos.gallery[0] ?? b.photos.hero} />
        <Compare photo={s.compare.photo} before={s.compare.before} after={s.compare.after} title={s.compare.title} kicker={c.compare} />
        <Process steps={s.process} title={c.process} />
        <Team b={b} />
        <Reviews b={b} />
        <section id="encarrec" className="section sbriefsec">
          <div className="wrap sbriefsec__grid">
            <div className="section__head rv">
              <p className="eyebrow mono">Encàrrec</p>
              <h2 className="display h2">{c.brief}</h2>
              <p className="muted">Respon quatre preguntes i t&apos;enviem una primera valoració en 48 hores. La primera visita és gratuïta.</p>
              <ul className="sbriefsec__facts mono">
                <li><span>Resposta</span>en 48 h</li>
                <li><span>Primera visita</span>gratuïta</li>
                <li><span>Telèfon</span>{b.phone}</li>
              </ul>
            </div>
            {b.whatsapp ? <Brief whatsapp={b.whatsapp} name={b.name} s={s} /> : null}
          </div>
        </section>
        <Faq b={b} />
        <Visit b={b} />
        <BigName name={b.name} phone={b.phone} email={b.email} />
      </main>
      <Reveals />
      <Footer b={b} base={base} />
      <MobileBar b={b} />
    </div>
  );
}
