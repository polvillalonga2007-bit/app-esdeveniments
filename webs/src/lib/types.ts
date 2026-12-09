export type Sector = "salut" | "bellesa" | "restauracio" | "rural" | "projectes";

/** Franges d'obertura d'un dia, en hora local ("09:00"). Llista buida = tancat. */
export type DayHours = { open: string; close: string }[];

export type Service = { name: string; description?: string; price?: string; duration?: string };

export type MenuSection = { title: string; items: { name: string; description?: string; price: string }[] };

export type Photo = { src: string; alt: string; credit?: string };

/** Vídeo en dues mides: sd (mòbil, 720p) i hd (ordinador, 1080p). */
export type VideoSet = { sd: string; hd: string; credit?: string };

export type Room = {
  name: string;
  text: string;
  guests: number;
  beds: string;
  size?: string;
  /** Preu per nit, p. ex. "95 €" */
  price: string;
  features: string[];
  photos: Photo[];
};

/** Dades pròpies d'un allotjament rural */
export type Stay = {
  rooms: Room[];
  /** Llogar la casa sencera */
  wholeHouse?: { guests: number; price: string; text: string };
  checkin: string;
  checkout: string;
  minNights: number;
  /** Número del Registre de Turisme de Catalunya */
  license: string;
  stats: { value: number; suffix?: string; label: string }[];
  amenities: string[];
  spaces: Photo[];
  nearby: { name: string; distance: string; text: string; photo: Photo }[];
  story: { title: string; text: string };
  ambient: { title: string; text: string; word: string };
  videos: { hero: VideoSet; ambient: VideoSet; pool?: VideoSet };
  directions: string;
};

/** Estudis d'arquitectura, constructores i enginyeries: una sola plantilla amb tres "camps". */
export type StudioField = "arquitectura" | "constructora" | "enginyeria";

export type Project = {
  name: string;
  place: string;
  year: string;
  /** Tipus d'encàrrec: "Habitatge unifamiliar", "Nau industrial"... */
  kind: string;
  /** Xifra clau: "240 m²", "18 mesos", "-42% consum" */
  metric: string;
  text: string;
  photo: Photo;
  video?: VideoSet;
};

export type Studio = {
  field: StudioField;
  /** Model 3D que es construeix a la portada */
  scene: "cases" | "torre" | "mecanisme";
  /** Paraula curta per al comptador de la portada: "Projectant", "Construint", "Calculant" */
  verb: string;
  /** Coordenades de l'oficina, per al detall tècnic de la portada */
  coords: string;
  videos: { hero: VideoSet; reel: VideoSet };
  reel: { kicker: string; title: string; text: string };
  stats: { value: number; suffix?: string; label: string }[];
  clients: string[];
  projects: Project[];
  disciplines: { name: string; text: string; tags: string[]; photo: Photo }[];
  process: { title: string; text: string }[];
  /** Comparador: la mateixa foto en "plànol" i acabada */
  compare: { photo: Photo; title: string; before: string; after: string };
  /** Opcions del formulari d'encàrrec */
  brief: { types: string[]; budgets: string[] };
  certifications?: string[];
};

export type Variant = {
  /** Composició (portada i ordre de seccions): 0, 1 o 2 */
  layout: number;
  /** Paleta de colors del sector: 0-3 */
  palette: number;
  /** Parella de tipografies del sector: 0-3 */
  type: number;
};

export type Business = {
  slug: string;
  name: string;
  sector: Sector;
  /** Què és, en una línia (va al títol gran) */
  headline: string;
  /** Una o dues frases sota el títol */
  intro: string;
  /** Un fet concret per a la portada (anys, especialitat...) */
  fact: string;
  town: string;
  /** Carrer sense número */
  street: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  /** dilluns = 0 ... diumenge = 6 */
  hours: DayHours[];
  services: Service[];
  menu?: MenuSection[];
  /** 3 punts: com treballem / per què nosaltres */
  steps: { title: string; text: string }[];
  /** Frase llarga per al moment tipogràfic */
  statement: string;
  notice?: { title: string; text: string };
  photos: { hero: Photo; steps: Photo[]; gallery: Photo[] };
  heroVideo?: string;
  team?: { name: string; role: string; text?: string; photo?: Photo }[];
  reviews?: { rating: number; count: number; items: { text: string; author: string; when?: string }[] };
  offers?: { title: string; text: string; price?: string; tag?: string }[];
  faq?: { q: string; a: string }[];
  stay?: Stay;
  studio?: Studio;
  /** Crèdit de fotos al peu (per defecte "Fotos: Unsplash") */
  credits?: string;
  legal: { owner: string; nif: string; address: string };
  variant: Variant;
  demo: boolean;
};
