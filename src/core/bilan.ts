import { FOODS } from './foods';
import { isTrainingSession } from './session';
import { rnd } from './swap';
import type { BilanEntry, Day, Session } from './types';

export type Perf = 'hausse' | 'stable' | 'baisse';
export interface Advice { text: string; sign: -1 | 0 | 1; days: number[] }

const NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const f1 = (x: number) => x.toFixed(1).replace('.', ',');
const cheatDay = (d: Day) => d.meals.some((m) => (m.cheat ?? 0) > 0);

/** Règles dans l'ordre : perfs en baisse ; taille ≥ +0,5 cm ; poids ≤ −1 kg ; sinon on garde le plan. */
export function analyse(w: number, t: number | null, perf: Perf, last: BilanEntry | undefined, sessions: Session[], plan: Day[]): Advice {
  const rest = plan.map((_, i) => i).filter((i) => !sessions[i].on && !cheatDay(plan[i]));
  const train = plan.map((_, i) => i).filter((i) => isTrainingSession(sessions[i]) && !cheatDay(plan[i]));
  const dn = (ix: number[]) => ix.map((i) => NAMES[i]).join(', ');
  if (!last) return { text: 'Premier relevé : il sert de référence. Prochain bilan dans 2 semaines.', sign: 0, days: [] };
  const dw = w - last.w;
  const dt = last.t && t ? t - last.t : null;
  if (perf === 'baisse') return { text: `Perfs en baisse : il te manque de l’énergie autour des séances. +1 portion de féculent (≈ +100 kcal) les jours de séance (${dn(train)}).`, sign: 1, days: train };
  if (dt !== null && dt >= 0.5) return { text: `Tour de taille +${f1(dt)} cm en 2 semaines : tu stockes. −1 portion de féculent (≈ −100 kcal) les jours de repos (${dn(rest)}).`, sign: -1, days: rest };
  if (dw <= -1) return { text: `Tu perds ${f1(Math.abs(dw))} kg en 2 semaines : trop vite pour garder ton muscle. +1 portion de féculent les jours de repos (${dn(rest)}).`, sign: 1, days: rest };
  if (dt === null) return { text: `Poids ${dw >= 0 ? '+' : ''}${f1(dw)} kg. ${t ? 'Premier tour de taille : il sert de référence.' : 'Mesure aussi ton tour de taille : c’est lui qui dit si tu sèches.'} On garde le plan, prochain bilan dans 2 semaines.`, sign: 0, days: [] };
  return { text: `Tour de taille ${dt <= 0 ? '' : '+'}${f1(dt)} cm, poids ${dw >= 0 ? '+' : ''}${f1(dw)} kg : tu sèches sans perdre trop vite. On garde le plan.`, sign: 0, days: [] };
}

/** ±1 portion (100 kcal) sur le plus gros féculent de chaque jour concerné. */
export function applyAdvice(plan: Day[], advice: Advice): Day[] {
  const next = structuredClone(plan);
  for (const i of advice.days) {
    let best: [string, number] | null = null;
    for (const m of next[i].meals) for (const it of m.items) {
      const f = FOODS[it[0]];
      if (f?.family === 'fec' && (!best || it[1] * f.kcal > best[1] * FOODS[best[0]].kcal)) best = it;
    }
    if (best) best[1] = Math.max(5, rnd(best[1] + (advice.sign * 100) / (FOODS[best[0]].kcal / 100)));
  }
  return next;
}
