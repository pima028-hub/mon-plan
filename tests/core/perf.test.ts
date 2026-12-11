import { expect, test } from 'vitest';
import { PLAN_V7 } from '../../src/core/foods';
import { checkDay } from '../../src/core/goals';
import { dayTotals } from '../../src/core/nutrition';
import { raceDay, raceRole } from '../../src/core/race';
import { parseSession, sessionFor } from '../../src/core/session';
import { effectiveDay, initialState } from '../../src/core/store';
import { mgAvg, mgDose, suppsFor } from '../../src/core/supps';

const lun = new Date(2026, 11, 14, 9);
const at = (d: number) => new Date(2026, 11, d, 9);

test('parseSession', () => {
  expect(parseSession('WOD 17 h')).toEqual({ on: true, type: 'WOD', time: 1020 });
  expect(parseSession('WYS BODY 14 h (hypertrophie)')).toEqual({ on: true, type: 'WYS BODY', time: 840 });
  expect(parseSession('Team WOD 10 h + CHEAT MEAL')).toEqual({ on: true, type: 'Team WOD', time: 600 });
  expect(parseSession('Repos').on).toBe(false);
});

test('rôles de course', () => {
  const race = { date: '2026-12-19', time: 660 };
  expect([17, 18, 19, 20, 21, 16].map((d) => raceRole(at(d), race))).toEqual(['J-2', 'J-1', 'J', 'J+1', null, null]);
  expect(raceRole(at(19), null)).toBeNull();
});

test('course samedi 11 h : jamais au-dessus de la limite, glucides chargés', () => {
  const s = { ...initialState(), race: { date: '2026-12-19', time: 660 } };
  for (const d of [17, 18, 19]) {
    const day = effectiveDay(s, at(d));
    const t = dayTotals(day);
    expect(t.k).toBeLessThanOrEqual(2450);
    expect(t.k).toBeGreaterThan(2350);
    expect(t.c).toBeGreaterThan(300);
    expect(day.meals.flatMap((m) => m.items.map(([n]) => n))).not.toContain('Lentilles');
    const ck = checkDay(day, s.goals, { training: true, raceLoad: true });
    expect(ck.gTarget).toBe(330);
  }
  expect(sessionFor(s, at(19))).toEqual({ on: true, type: 'Course HYROX', time: 660 });
});

test('J+1 : +1 portion de féculent si la limite le permet', () => {
  const r = raceDay(PLAN_V7[0], 'J+1', 2450);
  expect(dayTotals(r.day).k - dayTotals(PLAN_V7[0]).k).toBeGreaterThan(80);
  expect(r.lines.length).toBe(1);
  expect(raceDay(PLAN_V7[2], 'J+1', 2450).lines).toEqual([]); // mercredi 2 427 : pas de place
});

test('course supprimée : plus aucun jour adapté', () => {
  const s = { ...initialState(), race: null };
  expect(effectiveDay(s, at(19))).toEqual(PLAN_V7[5]);
});

test('magnésium : le plan v7 suffit (≈ 579 mg/j), pas de complément', () => {
  const s = initialState();
  const avg = mgAvg((d) => effectiveDay(s, d), lun);
  expect(Math.abs(avg - 579)).toBeLessThan(5);
  expect(mgDose(avg)).toBe(0);
  expect(mgDose(380)).toBe(100);
  expect(mgDose(160)).toBe(250);
  expect(mgDose(220)).toBe(200);
});

test('compléments du jour : créatine toujours, oméga-3 non (2 saumons), D3 en décembre, électrolytes jour J', () => {
  const s = initialState();
  const r = suppsFor(s, lun, (d) => effectiveDay(s, d));
  expect(r.take.map((x) => x.supp.id)).toEqual(['crea', 'vitd']);
  expect(r.skips.some((x) => x.startsWith('Oméga-3'))).toBe(true);
  expect(r.skips.some((x) => x.startsWith('Magnésium'))).toBe(true);
  const race = { ...s, race: { date: '2026-12-19', time: 660 } };
  expect(suppsFor(race, at(19), (d) => effectiveDay(race, d)).take.map((x) => x.supp.id)).toContain('elec');
  const summer = suppsFor(s, new Date(2026, 6, 13, 9), (d) => effectiveDay(s, d));
  expect(summer.take.map((x) => x.supp.id)).toEqual(['crea']);
});

test('oméga-3 si moins de 2 repas avec saumon', () => {
  const s = initialState();
  s.plan = structuredClone(s.plan);
  s.plan[5].meals.forEach((m) => { m.items = m.items.map(([n, g]) => [n === 'Saumon' ? 'Filet de poulet' : n, g]); });
  expect(suppsFor(s, lun, (d) => effectiveDay(s, d)).take.map((x) => x.supp.id)).toContain('omega');
});
