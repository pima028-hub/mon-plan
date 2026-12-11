import mgRaw from '../data/mg.json';
import { addDays } from './dates';
import { isRaceLoad, raceRole } from './race';
import { isTrainingSession, sessionFor } from './session';
import type { AppState, Day, Supp, SuppFreq } from './types';

/** Magnésium en mg pour 100 g (valeurs moyennes des tables). */
export const MG: Record<string, number> = mgRaw as Record<string, number>;
export const MG_TARGET = 400;

export const DEFAULT_SUPPS: Supp[] = [
  { id: 'crea', n: 'Créatine monohydrate', dose: 5, unit: 'g', freq: 'all', when: 'au déjeuner, mélangée au skyr', on: true, why: 'Indispensable · force, puissance, muscle' },
  { id: 'vitd', n: 'Vitamine D3', dose: 1000, unit: 'UI', freq: 'winter', when: 'au souper, avec un peu de gras', on: true, why: 'Indispensable d’octobre à avril en Belgique' },
  { id: 'omega', n: 'Oméga-3 (EPA + DHA)', dose: 2, unit: 'gélule', freq: 'omega', when: 'avec un repas', on: true, why: 'Selon ton menu : moins de 2 saumons dans la semaine' },
  { id: 'mg', n: 'Magnésium (bisglycinate)', dose: 0, unit: 'mg', freq: 'mg', when: 'le soir', on: true, why: 'Selon ton menu : calculé sur tes aliments' },
  { id: 'elec', n: 'Électrolytes (≈ 500 mg de sodium)', dose: 1, unit: 'dose', freq: 'race', when: 'dans 500 ml d’eau, autour du départ', on: true, why: 'Jour de course HYROX' },
  { id: 'caf', n: 'Caféine', dose: 150, unit: 'mg', freq: 'train', when: '1 h avant la séance', on: false, why: 'Optionnel · pas trop tard pour ton sommeil' },
];

export const FREQ_LABEL: Record<SuppFreq, string> = {
  all: 'Tous les jours', train: 'Jours de séance', winter: 'Oct. → avril', omega: 'Si < 2 saumons/sem.', mg: 'Si menu < 400 mg de Mg', race: 'Jour de course',
};
export const UNIT_STEP: Record<string, number> = { g: 1, mg: 50, UI: 500, gélule: 1, dose: 1 };

export const mgOfDay = (day: Day): number => day.meals.reduce((a, m) => a + m.items.reduce((b, [n, g]) => b + ((MG[n] ?? 0) * g) / 100, 0), 0);

/** Les 7 jours à partir de `date` (la semaine qui vient, telle qu'elle sera mangée). */
const week = (days: (d: Date) => Day, date: Date) => Array.from({ length: 7 }, (_, k) => days(addDays(date, k)));

export const mgAvg = (days: (d: Date) => Day, date: Date): number => week(days, date).reduce((a, d) => a + mgOfDay(d), 0) / 7;

export function mgDose(avg: number): number {
  const gap = MG_TARGET - avg;
  return gap <= 0 ? 0 : Math.min(250, Math.max(100, Math.ceil(gap / 50) * 50));
}

export const salmonMeals = (days: (d: Date) => Day, date: Date): number =>
  week(days, date).reduce((a, d) => a + d.meals.filter((m) => m.items.some(([n]) => n === 'Saumon')).length, 0);

export interface SuppToday { supp: Supp; dose: number; when: string }

export function suppsFor(s: AppState, date: Date, days: (d: Date) => Day): { take: SuppToday[]; skips: string[] } {
  const avg = mgAvg(days, date);
  const dose = mgDose(avg);
  const salmon = salmonMeals(days, date);
  const sess = sessionFor(s, date);
  const role = raceRole(date, s.race);
  const month = date.getMonth();
  const active = (sp: Supp): boolean => {
    if (!sp.on) return false;
    switch (sp.freq) {
      case 'train': return isTrainingSession(sess);
      case 'winter': return month >= 9 || month <= 3;
      case 'omega': return salmon < 2;
      case 'mg': return dose > 0;
      case 'race': return role === 'J';
      default: return true;
    }
  };
  const hh = (m: number) => `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  const take = s.supps.filter(active).map((sp) => ({
    supp: sp,
    dose: sp.freq === 'mg' ? dose : sp.dose,
    when: sp.freq === 'train' && sess.on ? `1 h avant la séance (${hh(Math.max(0, sess.time - 60))})` : sp.freq === 'mg' ? `${sp.when} · ton menu en apporte ≈ ${Math.round(avg)} mg/jour sur ${MG_TARGET}` : sp.when,
  }));
  const skips = s.supps
    .filter((sp) => sp.on && !active(sp) && (sp.freq === 'omega' || sp.freq === 'mg' || sp.freq === 'winter'))
    .map((sp) => sp.freq === 'omega' ? `Oméga-3 : pas besoin cette semaine, ${salmon} repas avec saumon au menu.`
      : sp.freq === 'mg' ? `Magnésium : pas besoin, ton menu en apporte ≈ ${Math.round(avg)} mg/jour (objectif ${MG_TARGET} mg).`
      : `${sp.n} : d’octobre à avril.`);
  return { take, skips };
}

export const unitText = (n: number, u: string) => `${String(n).replace('.', ',')} ${(u === 'gélule' || u === 'dose') && n > 1 ? u + 's' : u}`;
export { isRaceLoad };
