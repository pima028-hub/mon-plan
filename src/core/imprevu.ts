import { FOODS } from './foods';
import { shortMealName } from './goals';
import { dayTotals } from './nutrition';
import { OIL } from './courses';
import { rnd } from './swap';
import type { Day } from './types';

export const DISH_CATS = ['Tout', 'Resto', 'Snack', 'Boisson', 'Apéro', 'Dessert'];
export const DISHES: [cat: string, name: string, kcal: number][] = [
  ['Resto', 'Steak frites sauce', 1200], ['Resto', 'Boulets liégeois frites', 1150], ['Resto', 'Carbonnade frites', 1150], ['Resto', 'Moules frites', 1100],
  ['Resto', 'Vol-au-vent frites', 1050], ['Resto', 'Pâtes carbonara', 950], ['Resto', 'Pâtes bolognaise', 800], ['Resto', 'Risotto', 750],
  ['Resto', 'Salade César', 650], ['Resto', 'Poisson grillé, légumes, PDT', 650], ['Resto', 'Sushis (12 pièces)', 600], ['Resto', 'Poke bowl', 700],
  ['Resto', 'Wok / plat thaï', 800], ['Resto', 'Burger maison + frites', 1100], ['Resto', 'Pizza margherita (entière)', 900], ['Resto', 'Pizza garnie (entière)', 1100],
  ['Snack', 'Cornet de frites moyen', 600], ['Snack', 'Fricadelle', 250], ['Snack', 'Sauce (mayo, andalouse)', 150], ['Snack', 'Mitraillette', 1300],
  ['Snack', 'Pita / kebab frites', 1100], ['Snack', 'Big Mac', 550], ['Snack', 'Frites moyennes fast-food', 340], ['Snack', 'Sandwich jambon-fromage', 550],
  ['Snack', 'Sandwich club / poulet', 500], ['Snack', 'Croque-monsieur', 450], ['Snack', 'Wrap', 450], ['Snack', 'Quiche (part)', 450],
  ['Boisson', 'Bière pils 25 cl', 105], ['Boisson', 'Bière spéciale 33 cl', 220], ['Boisson', 'Verre de vin', 120], ['Boisson', 'Gin tonic', 180],
  ['Boisson', 'Cocktail', 250], ['Boisson', 'Coca 33 cl', 140],
  ['Apéro', 'Chips (poignée 30 g)', 160], ['Apéro', 'Cacahuètes (50 g)', 300], ['Apéro', 'Planche apéro (ta part)', 400], ['Apéro', 'Fromage en dés (50 g)', 200],
  ['Dessert', 'Dame blanche', 450], ['Dessert', 'Tiramisu', 400], ['Dessert', 'Gaufre de Liège', 400], ['Dessert', 'Moelleux chocolat', 450], ['Dessert', 'Glace 2 boules', 250],
];

const short1 = (n: string) => n.split(' / ')[0].replace(' (conserve)', '').replace(' surgelée nature', '');

/**
 * Réduit les autres repas pour revenir à `target` : d'abord l'huile (jusqu'à 5 g), puis les féculents
 * (jusqu'à 40 % de la portion). Repas suivants, du dernier vers l'imprévu ; s'il n'y en a pas, les repas précédents.
 * Les protéines ne bougent jamais. Modifie `day` et renvoie les lignes à afficher.
 */
export function rebalance(day: Day, skipMi: number, target: number): string[] {
  const lines: string[] = [];
  let excess = dayTotals(day).k - target;
  const after = day.meals.map((_, i) => i).filter((i) => i > skipMi).reverse();
  const order = after.length ? after : day.meals.map((_, i) => i).filter((i) => i < skipMi).reverse();
  for (let pass = 0; pass < 2 && excess > 0; pass++) {
    for (const mi of order) {
      if (excess <= 0) break;
      const m = day.meals[mi];
      if (m.cheat || m.imp) continue;
      for (const it of m.items) {
        if (excess <= 0) break;
        const f = FOODS[it[0]];
        if (!f) continue;
        if (pass === 0 && it[0] === OIL && it[1] > 5) {
          const was = it[1]; it[1] = 5; excess -= ((was - 5) * f.kcal) / 100;
          lines.push(`${shortMealName(m.name)} : huile ${was} → 5 g`);
        }
        if (pass === 1 && f.family === 'fec') {
          const minG = rnd(it[1] * 0.4);
          const cut = Math.min(it[1] - minG, Math.ceil(excess / (f.kcal / 100) / 5) * 5);
          if (cut > 0) {
            const was = it[1]; it[1] = was - cut; excess -= (cut * f.kcal) / 100;
            lines.push(`${shortMealName(m.name)} : ${short1(it[0])} ${was} → ${it[1]} g`);
          }
        }
      }
    }
  }
  return lines;
}

/**
 * Remplace le repas `mi` par un imprévu. `planned` = la journée prévue (pour l'objectif et le repas d'origine).
 * Renvoie la journée, les ajustements et l'excédent restant au-dessus de l'objectif.
 */
export function applyImprevu(current: Day, planned: Day, mi: number, items: { n: string; k: number }[], doRebalance: boolean, limit: number): { day: Day; lines: string[]; left: number; target: number } {
  const wasImp = !!current.meals[mi].imp;
  // Modifier un imprévu : on annule d'abord le précédent, le reste de la journée est gardé.
  const base = wasImp ? cancelImprevu(current, mi) : current;
  const orig = base.meals[mi].imp ? planned.meals[mi] : base.meals[mi];
  const day: Day = structuredClone(base);
  const tot = items.reduce((a, x) => a + Math.max(0, x.k || 0), 0);
  day.meals[mi] = { name: orig.name, imp: tot, impItems: items.map((x) => ({ ...x })), items: [], orig: structuredClone(orig) };
  const target = Math.min(dayTotals(planned).k, limit);
  const before = day.meals.map((m) => JSON.stringify(m.items));
  const snap = day.meals.map((m) => structuredClone(m.items));
  const lines = doRebalance && tot > 0 ? rebalance(day, mi, target) : [];
  const restore = snap.map((items, i) => ({ mi: i, items, after: structuredClone(day.meals[i].items) })).filter((r) => r.mi !== mi && JSON.stringify(day.meals[r.mi].items) !== before[r.mi]);
  if (restore.length) day.meals[mi].restore = restore;
  return { day, lines, left: dayTotals(day).k - target, target };
}

/** Annule l'imprévu du repas `mi` : le repas d'origine revient, et les repas rééquilibrés aussi. */
export function cancelImprevu(current: Day, mi: number): Day {
  const day = structuredClone(current);
  const { orig, restore } = day.meals[mi];
  // Les repas réduits pour rééquilibrer retrouvent leurs quantités.
  // (sauf si Pierre a changé ce repas depuis : son changement est gardé)
  for (const r of restore ?? []) if (day.meals[r.mi] && JSON.stringify(day.meals[r.mi].items) === JSON.stringify(r.after)) day.meals[r.mi].items = r.items;
  if (orig) day.meals[mi] = orig;
  return day;
}
