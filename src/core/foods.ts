import raw from '../data/plan-v7.json';
import type { Day, Family, Food } from './types';

type RawFood = [number, number, number, number, string, number, string];

export const FOODS: Record<string, Food> = Object.fromEntries(
  Object.entries(raw.F as unknown as Record<string, RawFood>).map(([name, f]) => [
    name,
    { kcal: f[0], p: f[1], l: f[2], g: f[3], family: f[4] as Family, fat: f[5] ? 1 : 0, state: f[6] },
  ]),
);

/** Plan v7, index 0 = Lundi. Ne jamais modifier : copier avec structuredClone. */
export const PLAN_V7: Day[] = raw.D as unknown as Day[];

/** Jamais proposés en suggestion. */
export const EXCL = ['Whey', 'Cannelle', 'Brocoli', 'Chou-fleur', 'Truite', 'Hareng', 'Maquereau', 'Sardines', 'Patate douce'];

export const FAMILY_LABEL: Record<Family, string> = {
  prot: 'Protéine', fec: 'Féculent', leg: 'Légume', fruit: 'Fruit', lait: 'Laitier', mg: 'Matière grasse', autre: 'Autre',
};
