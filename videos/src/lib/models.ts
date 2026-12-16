// Catàleg de models de vídeo. Aquest fitxer el fan servir el navegador i el
// servidor, així que només conté informació pública (cap clau).

export type Format = "9:16" | "16:9" | "1:1";

export type Qualitat = { id: string; nom: string; detall: string };

export type ModelInfo = {
  id: string;
  nom: string;
  descripcio: string;
  /** Space públic de Hugging Face que genera el vídeo. */
  space: string;
  /** Pot generar només a partir d'un text? */
  text: boolean;
  /** Pot animar una imatge? (si és false, no accepta imatge) */
  imatge: boolean;
  /** Necessita obligatòriament una imatge? */
  imatgeObligatoria: boolean;
  negatiu: boolean;
  formats: Format[];
  durades: number[];
  qualitats: Qualitat[];
  /** Temps aproximat que triga, per orientar. */
  temps: string;
};

export const MODELS: ModelInfo[] = [
  {
    id: "ltx",
    nom: "LTX Video",
    descripcio: "Ràpid. Fa vídeo a partir d'un text o anima una imatge.",
    space: "Lightricks/ltx-video-distilled",
    text: true,
    imatge: true,
    imatgeObligatoria: false,
    negatiu: true,
    formats: ["9:16", "16:9", "1:1"],
    durades: [2, 3, 5],
    qualitats: [
      { id: "rapida", nom: "Ràpida", detall: "512 px, gasta menys minuts" },
      { id: "alta", nom: "Alta", detall: "768 px, triga més" },
    ],
    temps: "30–90 s",
  },
  {
    id: "wan",
    nom: "Wan 2.2 (animar imatge)",
    descripcio: "Moviment molt natural. Necessita una imatge de partida.",
    space: "zerogpu-aoti/wan2-2-fp8da-aoti-faster",
    text: false,
    imatge: true,
    imatgeObligatoria: true,
    negatiu: true,
    formats: ["9:16", "16:9", "1:1"],
    durades: [2, 3, 5],
    qualitats: [
      { id: "rapida", nom: "Ràpida", detall: "4 passos, gasta menys minuts" },
      { id: "alta", nom: "Alta", detall: "6 passos, triga més" },
    ],
    temps: "40–120 s",
  },
];

export const modelPerId = (id: string) => MODELS.find((m) => m.id === id);

export const FORMATS: { id: Format; nom: string }[] = [
  { id: "9:16", nom: "Vertical 9:16" },
  { id: "16:9", nom: "Horitzontal 16:9" },
  { id: "1:1", nom: "Quadrat 1:1" },
];

export const EXEMPLES: { titol: string; prompt: string; negatiu?: string }[] = [
  {
    titol: "Platja al capvespre",
    prompt:
      "Onades suaus trencant en una platja de sorra daurada al capvespre, càmera lenta que avança arran d'aigua, llum càlida, reflexos realistes",
    negatiu: "borrós, deformat, text, marca d'aigua",
  },
  {
    titol: "Carrer de poble amb pluja",
    prompt:
      "Carrer empedrat d'un poble català de nit amb pluja fina, fanals que es reflecteixen als tolls, una persona amb paraigua caminant, pla general cinematogràfic",
    negatiu: "baixa qualitat, parpelleig, cares deformades",
  },
  {
    titol: "Bàsquet a càmera lenta",
    prompt:
      "Una pilota de bàsquet entrant a la cistella a càmera lenta en un pavelló, la xarxa es mou, focus de llum, gotes de suor a l'aire, estil retransmissió esportiva",
  },
  {
    titol: "Animar una foto",
    prompt:
      "La persona de la imatge somriu i gira lleugerament el cap, els cabells es mouen amb el vent, moviment natural i subtil de càmera",
    negatiu: "distorsió, membres extra, canvis de cara",
  },
];
