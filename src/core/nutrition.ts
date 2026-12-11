import { FOODS } from './foods';
import type { Day, Food, Meal, Totals } from './types';

const zero = (): Totals => ({ k: 0, p: 0, l: 0, c: 0, cheat: 0, unknown: [], imp: 0 });

function add(a: Totals, b: Totals): Totals {
  return { k: a.k + b.k, p: a.p + b.p, l: a.l + b.l, c: a.c + b.c, cheat: a.cheat + b.cheat, unknown: [...a.unknown, ...b.unknown], imp: a.imp + b.imp };
}

export function itemTotals(name: string, grams: number, foods: Record<string, Food> = FOODS): Totals {
  const f = foods[name];
  const g = Number.isFinite(grams) ? grams : 0;
  if (!f) return { ...zero(), unknown: [name] };
  return { k: (f.kcal * g) / 100, p: (f.p * g) / 100, l: (f.l * g) / 100, c: (f.g * g) / 100, cheat: 0, unknown: [], imp: 0 };
}

export function mealTotals(meal: Meal, foods: Record<string, Food> = FOODS): Totals {
  const t = meal.items.reduce((a, [n, g]) => add(a, itemTotals(n, g, foods)), zero());
  const imp = meal.imp ?? 0;
  return { ...t, k: t.k + imp, cheat: meal.cheat ?? 0, imp: imp > 0 ? 1 : 0 };
}

export function dayTotals(day: Day, foods: Record<string, Food> = FOODS): Totals {
  return day.meals.reduce((a, m) => add(a, mealTotals(m, foods)), zero());
}
