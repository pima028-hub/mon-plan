import { swapItem } from './swap';
import type { Day } from './types';

/**
 * Un changement décrit ce que Pierre a fait, par nom d'aliment, pour pouvoir l'appliquer
 * à la journée du jour ET au plan de la semaine (où les grammes peuvent différer).
 * Si l'aliment n'est pas dans le repas, la journée est renvoyée inchangée.
 */
export type Change = (day: Day) => { day: Day; note?: string };

/** Ligne visée : l'index s'il désigne bien cet aliment, sinon la première ligne de ce nom. */
const find = (day: Day, mi: number, name: string, idx?: number) => {
  const items = day.meals[mi]?.items;
  if (!items) return -1;
  if (idx !== undefined && items[idx]?.[0] === name) return idx;
  return items.findIndex(([n]) => n === name);
};

export const setGrams = (mi: number, name: string, grams: number, idx?: number): Change => (day) => {
  const i = find(day, mi, name, idx);
  if (i < 0) return { day };
  const next = structuredClone(day);
  next.meals[mi].items[i][1] = grams;
  return { day: next };
};

export const swap = (mi: number, oldName: string, newName: string, grams: number, idx?: number): Change => (day) => {
  const i = find(day, mi, oldName, idx);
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

export const removeItem = (mi: number, name: string, idx?: number): Change => (day) => {
  const i = find(day, mi, name, idx);
  if (i < 0) return { day };
  const next = structuredClone(day);
  next.meals[mi].items.splice(i, 1);
  return { day: next };
};

/** Remplace tout le contenu d'un repas (favori, variante). */
export const replaceMeal = (mi: number, items: [string, number][]): Change => (day) => {
  if (!day.meals[mi] || day.meals[mi].cheat) return { day };
  const next = structuredClone(day);
  next.meals[mi] = { ...next.meals[mi], items: structuredClone(items) };
  delete next.meals[mi].imp; delete next.meals[mi].impItems; delete next.meals[mi].orig; delete next.meals[mi].restore;
  return { day: next };
};
