import { addDays } from './dates';
import { FOODS } from './foods';
import type { Day } from './types';

export const OIL = "Huile d'olive";
/** Aliments achetés à la pièce : poids moyen d'une pièce. */
export const PIECES: Record<string, [grams: number, unit: string]> = { Banane: [120, 'bananes'], Pomme: [150, 'pommes'], 'Œufs entiers': [55, 'œufs'] };
const FISH = /Cabillaud|Saumon|Scampis|Thon/;
export const AISLES = ['Fruits & légumes', 'Boucherie & poissonnerie', 'Produits frais', 'Épicerie'];

export interface ShopRow {
  name: string;
  /** Quantité nécessaire, dans `unit`. */
  need: number;
  have: number;
  rest: number;
  unit: 'g' | 'ml' | string;
  /** Quantité à acheter, mise en forme (« 1,2 kg », « 3 bananes »). */
  text: string;
  /** « 22 bananes − 20 à la maison », si quelque chose est déjà à la maison. */
  sub: string;
  needText: string;
  enough: boolean;
}
export interface ShopGroup { name: string; rows: ShopRow[] }

export function aisleOf(name: string): number {
  const f = FOODS[name];
  if (!f) return 3;
  if (f.family === 'fruit' || (f.family === 'leg' && !/conserve|Ratatouille|Coulis|surgel|Poêlée/i.test(name))) return 0;
  if (f.family === 'prot' && !/Œufs|Blancs|Tofu/.test(name)) return 1;
  if (f.family === 'lait' || /Œufs|Blancs|Parmesan|Tofu/.test(name)) return 2;
  return 3;
}

const kg = (g: number) => (g >= 1000 ? `${(Math.ceil(g / 100) / 10).toLocaleString('fr-BE')} kg` : `${Math.ceil(g / 50) * 50} g`);

/** Total des grammes mangés sur la période (jours tels qu'ils seront mangés). */
export function totalsOver(days: (d: Date) => Day, start: Date, n: number): Record<string, number> {
  const tot: Record<string, number> = {};
  for (let k = 0; k < n; k++) for (const m of days(addDays(start, k)).meals) for (const [name, g] of m.items) tot[name] = (tot[name] ?? 0) + g;
  return tot;
}

/** Liste de courses : poids crus, pièces, ml d'huile ; ce qu'il y a à la maison est soustrait. */
export function shoppingList(days: (d: Date) => Day, start: Date, n: number, home: Record<string, number>): { groups: ShopGroup[]; enoughCount: number } {
  const tot = totalsOver(days, start, n);
  const groups: ShopGroup[] = AISLES.map((name) => ({ name, rows: [] }));
  let enoughCount = 0;
  for (const name of Object.keys(tot).sort((a, b) => a.localeCompare(b, 'fr'))) {
    const f = FOODS[name];
    let g = tot[name];
    if (g <= 0) continue;
    if (f?.family === 'prot' && f.state === 'cuit') g *= FISH.test(name) ? 1.25 : 1.3;
    let need: number; let unit: string; let fmt: (x: number) => string;
    if (PIECES[name]) { need = Math.ceil(g / PIECES[name][0]); unit = PIECES[name][1]; fmt = (x) => `${Math.ceil(x)} ${unit}`; }
    else if (name === OIL) { need = g / 0.92; unit = 'ml'; fmt = (x) => `${Math.ceil(x / 50) * 50} ml`; }
    else { need = g; unit = 'g'; fmt = kg; }
    const have = Math.max(0, home[name] ?? 0);
    const rest = need - have;
    const enough = rest <= (unit === 'g' ? 10 : 0);
    if (enough) enoughCount++;
    groups[aisleOf(name)].rows.push({ name, need, have, rest, unit, text: fmt(Math.max(0, rest)), sub: have > 0 ? `${fmt(need)} − ${fmt(have)} à la maison` : '', needText: fmt(need), enough });
  }
  return { groups: groups.filter((gr) => gr.rows.length), enoughCount };
}

export function shareText(groups: ShopGroup[], range: string, done: Record<string, boolean> = {}): string {
  const parts = groups
    .map((gr) => ({ name: gr.name, rows: gr.rows.filter((r) => !r.enough && !done[r.name]) }))
    .filter((gr) => gr.rows.length)
    .map((gr) => `\n${gr.name}\n${gr.rows.map((r) => `- ${r.name} : ${r.text}`).join('\n')}`);
  return `Courses · ${range}\n${parts.join('\n')}`;
}
