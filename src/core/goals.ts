import { FOODS } from './foods';
import { dayTotals } from './nutrition';
import type { Day, Goals, Totals } from './types';

export const DEFAULT_GOALS: Goals = { limit: 2450, p: 140, lmin: 45, lmax: 75, grest: 240, gtrain: 300 };

/** WOD, HYROX, Team WOD et Course comptent comme séance ; WYS BODY et Repos comme repos. */
export const isTrainingType = (type: string): boolean => /^(WOD|HYROX|Team WOD|Course)\b/i.test(type.trim());

const hasCheat = (day: Day) => day.meals.some((m) => (m.cheat ?? 0) > 0);

export interface DayCheck {
  totals: Totals;
  /** Macros non contrôlées (cheat meal ou imprévu). */
  skip: boolean;
  why: string;
  over: boolean;
  pOk: boolean;
  lOk: boolean;
  gOk: boolean;
  gTarget: number;
}

/** `ctx.training` : séance du jour (sinon déduite du type du jour) ; `ctx.raceLoad` : J-2, J-1 ou J d'une course. */
export function checkDay(day: Day, goals: Goals, ctx: { training?: boolean; raceLoad?: boolean } = {}): DayCheck {
  const totals = dayTotals(day);
  const cheat = hasCheat(day);
  const skip = cheat || totals.imp > 0;
  const training = ctx.training ?? isTrainingType(day.type);
  const gTarget = ctx.raceLoad ? Math.round((goals.gtrain * 1.1) / 10) * 10 : training ? goals.gtrain : goals.grest;
  return {
    totals,
    skip,
    gTarget,
    over: !cheat && totals.k > goals.limit,
    why: cheat ? 'jour cheat meal' : totals.imp > 0 ? 'imprévu : macros inconnues' : '',
    pOk: skip || totals.p >= goals.p,
    lOk: skip || (totals.l >= goals.lmin && totals.l <= goals.lmax),
    gOk: skip || Math.abs(totals.c - gTarget) <= gTarget * 0.1,
  };
}

/** Nom court d'un repas : « Souper (après séance) » → « Souper ». */
export const shortMealName = (name: string): string => name.replace(/\s*\(.*\)/, '').replace(/ \d+ h.*$/, '').trim();

export interface Fix {
  mealIndex: number;
  itemIndex: number;
  name: string;
  meal: string;
  newGrams: number;
  text: string;
}

/** Premier féculent, en partant du dernier repas, assez gros pour absorber l'excédent (réduction au multiple de 5 g supérieur). */
export function suggestFix(day: Day, limit: number): Fix | null {
  if (hasCheat(day)) return null;
  const excess = dayTotals(day).k - limit;
  if (excess <= 0) return null;
  for (let mi = day.meals.length - 1; mi >= 0; mi--) {
    const items = day.meals[mi].items;
    for (let ii = 0; ii < items.length; ii++) {
      const [name, grams] = items[ii];
      const f = FOODS[name];
      if (!f || f.family !== 'fec' || f.kcal <= 0) continue;
      const cut = Math.ceil(excess / (f.kcal / 100) / 5) * 5;
      if (cut < grams) {
        const meal = shortMealName(day.meals[mi].name);
        return { mealIndex: mi, itemIndex: ii, name, meal, newGrams: grams - cut, text: `−${cut} g de ${name} au ${meal}` };
      }
    }
  }
  return null;
}
