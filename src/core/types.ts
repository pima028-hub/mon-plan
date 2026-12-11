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
}

export interface Day {
  name: string;
  type: string;
  meals: Meal[];
}

export interface Totals {
  k: number;
  p: number;
  l: number;
  c: number;
  cheat: number;
  /** Noms des aliments absents de la table (comptés pour 0). */
  unknown: string[];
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

export interface AppState {
  version: 1;
  /** Plan de la semaine tel que modifié par Pierre (index 0 = Lundi). */
  plan: Day[];
  /** Changements « aujourd'hui seulement », par date locale YYYY-MM-DD. */
  overrides: Record<string, Day>;
  goals: Goals;
  theme: Theme;
}
