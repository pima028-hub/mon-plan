import { FOODS } from './foods';
import { shortMealName } from './goals';
import { dayTotals } from './nutrition';
import { isoGrams, rnd } from './swap';
import type { Day, Race } from './types';

export type RaceRole = 'J-2' | 'J-1' | 'J' | 'J+1';

export const WHITE: Record<string, string> = {
  'Riz complet': 'Riz blanc / basmati', 'Pâtes complètes': 'Pâtes blanches', 'Pain complet': 'Pain blanc / baguette', Quinoa: 'Riz blanc / basmati',
  Boulgour: 'Riz blanc / basmati', Lentilles: 'Riz blanc / basmati', 'Pois chiches': 'Riz blanc / basmati', 'Petits pois': 'Riz blanc / basmati',
};
export const MAINFEC = ['Riz blanc / basmati', 'Pâtes blanches', 'Pommes de terre / grenailles', 'Pain blanc / baguette', 'Semoule couscous', "Flocons d'avoine"];

const short1 = (n: string) => n.split(' / ')[0].replace(' (conserve)', '').replace(' surgelée nature', '');

/** Rôle d'une date par rapport à la course (J-2 … J+1), sinon null. */
export function raceRole(date: Date, race: Race | null): RaceRole | null {
  if (!race) return null;
  const [y, m, d] = race.date.split('-').map(Number);
  const r = new Date(y, m - 1, d, 12);
  const x = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const diff = Math.round((x.getTime() - r.getTime()) / 86_400_000);
  return diff === -2 ? 'J-2' : diff === -1 ? 'J-1' : diff === 0 ? 'J' : diff === 1 ? 'J+1' : null;
}

export const isRaceLoad = (role: RaceRole | null) => role === 'J-2' || role === 'J-1' || role === 'J';

/** Adapte une journée du plan à la course. Ne dépasse jamais `limit`. */
export function raceDay(day0: Day, role: RaceRole, limit: number): { day: Day; lines: string[] } {
  const day: Day = structuredClone(day0);
  const lines: string[] = [];
  const live = day.meals.filter((m) => !m.cheat && !m.imp);
  const kcalOf = (n: string, g: number) => (FOODS[n]?.kcal ?? 0) * g;
  if (role === 'J+1') {
    let best: { it: [string, number]; m: string } | null = null;
    for (const m of live) for (const it of m.items) {
      if (FOODS[it[0]]?.family === 'fec' && MAINFEC.includes(it[0]) && (!best || kcalOf(it[0], it[1]) > kcalOf(best.it[0], best.it[1]))) best = { it, m: m.name };
    }
    if (best && dayTotals(day).k + 100 <= limit) {
      const was = best.it[1];
      best.it[1] = rnd(was + 100 / (FOODS[best.it[0]].kcal / 100));
      lines.push(`${shortMealName(best.m)} : ${short1(best.it[0])} ${was} → ${best.it[1]} g (+1 portion, récupération)`);
    }
    return { day, lines };
  }
  for (const m of live) for (const it of m.items) {
    const f = FOODS[it[0]];
    if (!f) continue;
    const to = WHITE[it[0]];
    if (to) {
      const g = isoGrams(it[0], it[1], to);
      lines.push(`${shortMealName(m.name)} : ${short1(it[0])} ${it[1]} g → ${short1(to)} ${g} g`);
      it[0] = to; it[1] = g;
    } else if (f.family === 'leg' && it[1] > 150) {
      const was = it[1];
      it[1] = rnd(Math.max(150, was * 0.5));
      lines.push(`${shortMealName(m.name)} : ${short1(it[0])} ${was} → ${it[1]} g (moins de fibres)`);
    }
  }
  const room = limit - 20 - dayTotals(day).k;
  const cands: { it: [string, number]; m: string }[] = [];
  for (const m of live) for (const it of m.items) if (MAINFEC.includes(it[0])) cands.push({ it, m: m.name });
  cands.sort((a, b) => kcalOf(b.it[0], b.it[1]) - kcalOf(a.it[0], a.it[1]));
  const top = cands.slice(0, 2);
  if (room > 40) for (const c of top) {
    const add = Math.floor(room / top.length / (FOODS[c.it[0]].kcal / 100) / 5) * 5;
    if (add > 0) {
      const was = c.it[1];
      c.it[1] = was + add;
      lines.push(`${shortMealName(c.m)} : ${short1(c.it[0])} ${was} → ${c.it[1]} g (glucides en plus)`);
    }
  }
  return { day, lines };
}

export const RACE_TEXT: Record<RaceRole, string> = {
  'J-2': 'On charge en glucides sans dépasser ta limite : céréales blanches, moins de légumineuses et de légumes (ventre léger), plus de féculents.',
  'J-1': 'Même principe qu’hier. Souper simple et connu, rien de nouveau. Bois bien.',
  J: 'Dernier vrai repas 3 h avant le départ, une banane 45 min avant. Électrolytes autour du départ.',
  'J+1': 'Récupération : une portion de féculent en plus, protéines comme d’habitude.',
};

