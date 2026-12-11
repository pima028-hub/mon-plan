import { EXCL, FOODS } from './foods';
import type { Food, Meal } from './types';

/** Arrondi des grammes : 5 g (minimum 5), 10 g au-delà de 200 g. */
export const rnd = (g: number): number => (g > 200 ? Math.round(g / 10) * 10 : Math.max(5, Math.round(g / 5) * 5));

/**
 * Grammage équivalent. Même famille : protéine → protéines égales, légume → même poids.
 * Sinon (et autres familles) : kcal égales.
 */
export function isoGrams(oldName: string, oldGrams: number, newName: string, foods: Record<string, Food> = FOODS): number {
  const o = foods[oldName];
  const n = foods[newName];
  if (!o || !n) return oldGrams;
  if (o.family === n.family) {
    if (o.family === 'prot' && n.p > 0) return rnd((oldGrams * o.p) / n.p);
    if (o.family === 'leg') return rnd(oldGrams);
  }
  return n.kcal > 0 ? rnd((oldGrams * o.kcal) / n.kcal) : oldGrams;
}

const excluded = (name: string) => EXCL.some((x) => name.includes(x));

/** Remplaçants de la même famille, sans exclusions ni l'aliment lui-même, triés par nom. */
export function candidates(oldName: string, foods: Record<string, Food> = FOODS): string[] {
  const o = foods[oldName];
  if (!o) return [];
  return Object.keys(foods)
    .filter((n) => n !== oldName && foods[n].family === o.family && !excluded(n))
    .sort((a, b) => a.localeCompare(b, 'fr'));
}

/**
 * Remplace l'aliment `index` du repas. Si une protéine grasse entre (et qu'il n'y en avait pas),
 * retire 5 g d'huile du repas (jamais sous 0) et renvoie la note à afficher.
 */
export function swapItem(meal: Meal, index: number, newName: string, grams?: number, foods: Record<string, Food> = FOODS): { meal: Meal; oilNote?: string } {
  const next: Meal = structuredClone(meal);
  const [oldName, oldGrams] = next.items[index];
  next.items[index] = [newName, grams ?? isoGrams(oldName, oldGrams, newName, foods)];
  const becameFat = foods[newName]?.fat === 1 && foods[oldName]?.fat !== 1;
  if (!becameFat) return { meal: next };
  const oil = next.items.find(([n]) => foods[n]?.family === 'mg' && n.includes('Huile'));
  if (!oil || oil[1] <= 0) return { meal: next };
  const before = oil[1];
  oil[1] = Math.max(0, before - 5);
  return { meal: next, oilNote: `Huile ajustée : ${before} → ${oil[1]} g` };
}
