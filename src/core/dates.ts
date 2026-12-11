import type { Day } from './types';

/** Lundi = 0 … Dimanche = 6. */
export const weekdayIndex = (d: Date): number => (d.getDay() + 6) % 7;

const pad = (n: number) => String(n).padStart(2, '0');

/** Date locale au format YYYY-MM-DD. */
export const isoDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Heure d'un repas en minutes, lue dans son nom (« 7 h », « 15 h 15 ») ; sinon Dîner 12:30, Souper 19:30. */
export function mealTime(name: string): number {
  const m = /(\d{1,2}) h(?: (\d{2}))?/.exec(name);
  if (m) return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
  if (/^Dîner/i.test(name)) return 12 * 60 + 30;
  if (/^Souper/i.test(name)) return 19 * 60 + 30;
  return 12 * 60;
}

/** Dernier repas dont l'heure est atteinte à 30 min près ; avant le premier repas → 0. */
export function currentMealIndex(day: Day, now: Date): number {
  const t = now.getHours() * 60 + now.getMinutes() + 30;
  let idx = 0;
  day.meals.forEach((m, i) => {
    if (mealTime(m.name) <= t) idx = i;
  });
  return idx;
}

/** Saisie de grammes : virgule ou point ; vide, nul ou invalide → valeur précédente ; plafond 2 000 g. */
export function parseGrams(input: string, previous: number): number {
  const n = parseFloat(input.replace(',', '.').replace(/[^0-9.\-]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return previous;
  return Math.min(2000, n);
}

/** Même heure locale, `n` jours plus tard (midi pour éviter les changements d'heure). */
export const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
