import { FOODS } from '../core/foods';
import { rnd } from '../core/swap';

/** 2427 → « 2 427 » (espace fine insécable), 12.5 → « 12,5 ». */
export const fr = (n: number): string => {
  const r = Math.round(n * 10) / 10;
  const [i, d] = Math.abs(r).toFixed(Number.isInteger(r) ? 0 : 1).split('.');
  return (r < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (d ? ',' + d : '');
};
export const kcal = (n: number) => fr(Math.round(n));

const RAW2COOK: Record<string, number> = { 'Riz blanc / basmati': 2.5, 'Riz complet': 2.5, 'Pâtes complètes': 2.2, 'Pâtes blanches': 2.2, Quinoa: 2.7, 'Semoule couscous': 2.3, Boulgour: 2.5 };
const FISH = /Cabillaud|Saumon|Scampis|Thon/;

/** État de pesée, avec l'équivalent cru ou cuit quand il est utile. */
export function stateText(name: string, grams: number): string {
  const f = FOODS[name];
  if (!f) return 'valeurs inconnues';
  const st = f.state || '';
  if (st === 'cru' && RAW2COOK[name] && grams) return `cru · ≈ ${rnd(grams * RAW2COOK[name])} g une fois cuit`;
  if (st === 'cuit' && f.family === 'prot' && grams) return `cuit · ≈ ${rnd(grams * (FISH.test(name) ? 1.25 : 1.3))} g cru`;
  if (st === 'cru ou cuit') return 'cru ou cuit (même valeur)';
  if (st === 'sec') return 'poids sec';
  return st;
}

export const shortType = (t: string) => t.replace(' (hypertrophie)', '').replace('+ CHEAT MEAL', '+ cheat meal');
