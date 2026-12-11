import { swapItem } from './swap';
import type { Day } from './types';

/**
 * Un changement décrit ce que Pierre a fait, par nom d'aliment, pour pouvoir l'appliquer
 * à la journée du jour ET au plan de la semaine (où les grammes peuvent différer).
 * Si l'aliment n'est pas dans le repas, la journée est renvoyée inchangée.
 */
export type Change = (day: Day) => { day: Day; note?: string };

const find = (day: Day, mi: number, name: string) => day.meals[mi]?.items.findIndex(([n]) => n === name) ?? -1;

export const setGrams = (mi: number, name: string, grams: number): Change => (day) => {
  const i = find(day, mi, name);
  if (i < 0) return { day };
  const next = structuredClone(day);
  next.meals[mi].items[i][1] = grams;
  return { day: next };
};

export const swap = (mi: number, oldName: string, newName: string, grams: number): Change => (day) => {
  const i = find(day, mi, oldName);
  if (i < 0) return { day };
  const r = swapItem(day.meals[mi], i, newName, grams);
  const next = structuredClone(day);
  next.meals[mi] = r.meal;
  return { day: next, note: r.oilNote };
};

export const addItem = (mi: number, name: string, grams: number): Change => (day) => {
  if (!day.meals[mi]) return { day };
  const next = structuredClone(day);
  next.meals[mi].items.push([name, grams]);
  return { day: next };
};

export const removeItem = (mi: number, name: string): Change => (day) => {
  const i = find(day, mi, name);
  if (i < 0) return { day };
  const next = structuredClone(day);
  next.meals[mi].items.splice(i, 1);
  return { day: next };
};
