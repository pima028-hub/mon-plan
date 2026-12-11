export type Family = 'prot' | 'fec' | 'leg' | 'fruit' | 'lait' | 'mg' | 'autre';

/** Valeurs pour 100 g, dans l'état indiqué par `state` (cru, cuit, égoutté…). */
export interface Food {
  kcal: number;
  p: number;
  l: number;
  g: number;
  family: Family;
  /** 1 = protéine grasse : retire une portion de matière grasse du repas. */
  fat: 0 | 1;
  state: string;
}

export type Item = [name: string, grams: number];

export interface Meal {
  name: string;
  items: Item[];
  note?: string;
  /** Budget du cheat meal en kcal (non détaillé, hors garde-fou). */
  cheat?: number;
  /** Repas imprévu : total kcal, éléments et repas prévu d'origine. */
  imp?: number;
  impItems?: { n: string; k: number }[];
  orig?: Meal;
  /** Quantités des autres repas avant le rééquilibrage, pour annuler l'imprévu. */
  restore?: { mi: number; items: Item[]; after: Item[] }[];
}

export interface Day {
  name: string;
  type: string;
  meals: Meal[];
  /** Menu pris d'un autre jour (nom de ce jour, en minuscules). */
  moved?: string;
}

export interface Totals {
  k: number;
  p: number;
  l: number;
  c: number;
  cheat: number;
  /** Noms des aliments absents de la table (comptés pour 0). */
  unknown: string[];
  /** Nombre de repas imprévus (macros inconnues). */
  imp: number;
}

export interface Goals {
  limit: number;
  p: number;
  lmin: number;
  lmax: number;
  grest: number;
  gtrain: number;
}

export type Theme = 'auto' | 'light' | 'dark';

export interface Session {
  on: boolean;
  /** WOD, HYROX, WYS BODY, Team WOD, Course, Autre (ou Course HYROX, posé par la course). */
  type: string;
  /** Minutes depuis minuit. */
  time: number;
}

export interface Race {
  /** Date locale YYYY-MM-DD. */
  date: string;
  time: number;
}

export type SuppFreq = 'all' | 'train' | 'winter' | 'omega' | 'mg' | 'race';

export interface Supp {
  id: string;
  n: string;
  dose: number;
  unit: string;
  freq: SuppFreq;
  when: string;
  on: boolean;
  why: string;
}

export interface Fav {
  name: string;
  items: Item[];
}

export interface BilanEntry {
  /** Date locale YYYY-MM-DD. */
  date: string;
  w: number;
  t: number | null;
}

export interface AppState {
  version: 2;
  /** Plan de la semaine tel que modifié par Pierre (index 0 = Lundi). */
  plan: Day[];
  /** Changements « aujourd'hui seulement », par date locale YYYY-MM-DD. */
  overrides: Record<string, Day>;
  goals: Goals;
  theme: Theme;
  /** Séance prévue par jour de la semaine. */
  sessions: Session[];
  /** Séance changée pour une date seulement. */
  sessOverrides: Record<string, Session>;
  race: Race | null;
  /** Aliments jamais proposés. */
  excl: string[];
  /** Aliments créés par Pierre (saisie, Open Food Facts). */
  customFoods: Record<string, Food>;
  favs: Fav[];
  supps: Supp[];
  /** Courses : quantités déjà à la maison (g, ml ou pièces selon l'aliment). */
  home: Record<string, number>;
  hist: BilanEntry[];
  /** Date de la dernière sauvegarde exportée. */
  lastExport: string | null;
}
