import type { Business, Variant } from "@/lib/types";
import { themeStyle, palettes } from "@/lib/themes";
import { Faq, Footer, maps, MobileBar, Notice, Offers, Reviews, tel } from "./Site";
import { Header, HorizontalGallery, Img, Reveals, WordHighlight } from "./motion";
import { BookingForm, CinemaHero, Counters, KnockoutVideo, Nearby, Progress, Rooms, SmartVideo } from "./rural";

const heroKinds = ["cinema", "window", "arch"] as const;

/** Plantilla del sector "cases rurals": vídeo a pantalla completa, habitacions que s'apilen,
 *  paraula retallada sobre vídeo, entorn amb fotos que segueixen el punter i reserva per WhatsApp. */
export default function RuralSite({ b, v, base }: { b: Business; v: Variant; base: string }) {
  const s = b.stay!;
  const kind = heroKinds[v.layout] ?? "cinema";
  const dark = !!palettes.rural[v.palette]?.dark;
  const intro = (
    <section id="casa" className="section rintro">
      <div className="wrap">
        <div className="rintro__grid">
          <div className="section__head rv">
            <p className="eyebrow">La casa</p>
            <h2 className="display h2">{s.story.title}</h2>
            <p className="muted rintro__text">{s.story.text}</p>
          </div>
          <div className="rintro__photos">
            <div className="frame rv rv--img rintro__a"><Img photo={b.photos.gallery[0]} sizes="(min-width: 900px) 30vw, 60vw" /></div>
            <div className="frame rv rv--img rintro__b"><Img photo={b.photos.gallery[1]} sizes="(min-width: 900px) 22vw, 45vw" /></div>
          </div>
        </div>
        <Counters stats={s.stats} />
      </div>
    </section>
  );
  const rooms = (
    <section id="habitacions" className="section rrooms">
      <div className="wrap">
        <div className="section__head rv">
          <p className="eyebrow">Les habitacions</p>
          <h2 className="display h2">Quatre maneres de dormir dins la pedra</h2>
          <p className="muted">Totes amb bany propi, llençols de cotó i esmorzar inclòs. Entrada {s.checkin}, sortida {s.checkout}.</p>
        </div>
        <Rooms rooms={s.rooms} />
        {s.wholeHouse ? (
          <div className="whole rv">
            <div>
              <p className="eyebrow">Per a grups i famílies</p>
              <h3 className="display h2">Tota la casa per a vosaltres</h3>
              <p className="muted">{s.wholeHouse.text}</p>
            </div>
            <div className="whole__price">
              <span className="display">{s.wholeHouse.price}</span>
              <span className="muted">/ nit · fins a {s.wholeHouse.guests} persones</span>
              <a className="btn" href="#reserva">Demana-la</a>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
  const pool = s.videos.pool ? (
    <section className="section ramen">
      <div className="wrap ramen__grid">
        <div className="ramen__media rv rv--img"><SmartVideo video={s.videos.pool} poster={b.photos.gallery[2]} /></div>
        <div>
          <div className="section__head rv">
            <p className="eyebrow">Tot inclòs</p>
            <h2 className="display h2">El que trobaràs quan arribis</h2>
          </div>
          <ul className="amen">
            {s.amenities.map((a, i) => <li key={a} className="rv" style={{ ["--d" as string]: `${i * 50}ms` }}><span>{a}</span></li>)}
          </ul>
        </div>
      </div>
    </section>
  ) : null;
  const order = v.layout === 1 ? [rooms, intro] : [intro, rooms];

  return (
    <div className={`site site--rural rural--${kind}`} style={themeStyle("rural", v)} data-sector="rural">
      <a href="#habitacions" className="skip">Salta al contingut</a>
      <Progress />
      {b.demo ? <div className="ribbon">Demo de Vora Digital · no és una web real</div> : null}
      <Header name={b.name} phone={b.phone} light={kind === "cinema"} cta={{ href: "#reserva", label: "Reserva" }}
        links={[{ href: "#habitacions", label: "Habitacions" }, { href: "#entorn", label: "L'entorn" }, { href: "#arribar", label: "Com arribar" }]} />
      <main>
        <CinemaHero kind={kind} headline={b.headline} fact={b.fact} intro={b.intro} hero={b.photos.hero} video={s.videos.hero} minNights={s.minNights}
          stats={b.reviews ? `★ ${b.reviews.rating.toLocaleString("ca")} · ${b.reviews.count} opinions` : undefined} />
        <Notice b={b} />
        {order[0]}
        {order[1]}
        <KnockoutVideo video={s.videos.ambient} poster={s.nearby[s.nearby.length - 1]?.photo ?? b.photos.hero} word={s.ambient.word} title={s.ambient.title} text={s.ambient.text} dark={dark} />
        {pool}
        <HorizontalGallery photos={s.spaces} title="Racons per no fer res" kicker="Espais comuns" />
        <section id="entorn" className="section rnear">
          <div className="wrap">
            <div className="section__head rv">
              <p className="eyebrow">L&apos;entorn</p>
              <h2 className="display h2">Surts per la porta i ja hi ets</h2>
            </div>
            <Nearby items={s.nearby} />
          </div>
        </section>
        <WordHighlight text={b.statement} kicker="Per què venir" />
        <Reviews b={b} />
        <Offers b={b} />
        <section id="reserva" className="section rbook">
          <div className="wrap contact__grid">
            <div className="section__head rv">
              <p className="eyebrow">Reserva</p>
              <h2 className="display h2">Tria dates i et diem si hi ha lloc</h2>
              <p className="muted">Responem el mateix dia. Per confirmar, et demanem un 30% per transferència i la resta quan arribes.</p>
              <ul className="rbook__facts">
                <li><span>Entrada</span>{s.checkin}</li>
                <li><span>Sortida</span>{s.checkout}</li>
                <li><span>Estada mínima</span>{s.minNights} nits en caps de setmana</li>
              </ul>
            </div>
            {b.whatsapp ? <BookingForm whatsapp={b.whatsapp} name={b.name} stay={s} /> : null}
          </div>
        </section>
        <Faq b={b} />
        <section id="arribar" className="section visit">
          <div className="wrap visit__grid">
            <div>
              <p className="eyebrow">Com arribar-hi</p>
              <h2 className="display h2 visit__street">{b.street}, {b.town}</h2>
              <p className="muted">{s.directions}</p>
              <div className="actions">
                <a className="btn" href={maps(b)} target="_blank" rel="noopener">Obre a Google Maps</a>
                <a className="btn btn--ghost" href={tel(b.phone)}>Truca al {b.phone}</a>
              </div>
            </div>
            <dl className="hours">
              <div className="hours__row"><dt>Entrada</dt><dd>{s.checkin}</dd></div>
              <div className="hours__row"><dt>Sortida</dt><dd>{s.checkout}</dd></div>
              <div className="hours__row"><dt>Atenció telefònica</dt><dd>cada dia, de 9 a 20 h</dd></div>
              <div className="hours__row hours__row--contact"><dt>Telèfon</dt><dd><a className="link" href={tel(b.phone)}>{b.phone}</a></dd></div>
              {b.email ? <div className="hours__row hours__row--contact"><dt>Correu</dt><dd><a className="link" href={`mailto:${b.email}`}>{b.email}</a></dd></div> : null}
            </dl>
          </div>
        </section>
      </main>
      <Reveals />
      <Footer b={b} base={base} />
      <MobileBar b={b} />
    </div>
  );
}
