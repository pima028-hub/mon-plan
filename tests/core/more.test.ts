import { expect, test } from 'vitest';
import { analyse, applyAdvice } from '../../src/core/bilan';
import { shareText, shoppingList } from '../../src/core/courses';
import { FOODS, PLAN_V7, setCustomFoods } from '../../src/core/foods';
import { guessFamily, offToFood } from '../../src/core/foodsdb';
import { applyImprevu, cancelImprevu } from '../../src/core/imprevu';
import { dayTotals } from '../../src/core/nutrition';
import { defaultSessions } from '../../src/core/session';
import { applyChange, effectiveDay, initialState } from '../../src/core/store';
import { setGrams } from '../../src/core/changes';
import { variants } from '../../src/core/variants';

const lun = new Date(2026, 11, 14, 9);

test('courses 7 jours : poids crus, pièces, huile en ml, rayons', () => {
  const s = initialState();
  const { groups } = shoppingList((d) => effectiveDay(s, d), lun, 7, {});
  const row = (n: string) => groups.flatMap((g) => g.rows).find((r) => r.name === n)!;
  expect(groups.map((g) => g.name)).toEqual(['Fruits & légumes', 'Boucherie & poissonnerie', 'Produits frais', 'Épicerie']);
  const poulet = PLAN_V7.flatMap((d) => d.meals.flatMap((m) => m.items)).filter(([n]) => n === 'Filet de poulet').reduce((a, [, g]) => a + g, 0);
  expect(row('Filet de poulet').need).toBeCloseTo(poulet * 1.3);
  expect(row('Banane').unit).toBe('bananes');
  expect(row("Huile d'olive").unit).toBe('ml');
  expect(groups[1].rows.some((r) => r.name === 'Saumon')).toBe(true);
});
test('courses : à la maison soustrait, assez = masqué du partage', () => {
  const s = initialState();
  const { groups, enoughCount } = shoppingList((d) => effectiveDay(s, d), lun, 7, { Banane: 100 });
  const b = groups.flatMap((g) => g.rows).find((r) => r.name === 'Banane')!;
  expect(b.enough).toBe(true);
  expect(enoughCount).toBe(1);
  expect(shareText(groups, 'du lundi')).not.toContain('Banane');
  const half = shoppingList((d) => effectiveDay(s, d), lun, 7, { Banane: 2 }).groups.flatMap((g) => g.rows).find((r) => r.name === 'Banane')!;
  expect(half.sub).toMatch(/− 2 bananes à la maison$/);
});
test('courses : changement du jour pris ce jour-là seulement', () => {
  const s = applyChange(initialState(), lun, setGrams(0, 'Banane', 0), 'today').state;
  const one = shoppingList((d) => effectiveDay(s, d), lun, 8, {}).groups.flatMap((g) => g.rows).find((r) => r.name === 'Banane')!;
  const ref = shoppingList((d) => effectiveDay(initialState(), d), lun, 8, {}).groups.flatMap((g) => g.rows).find((r) => r.name === 'Banane')!;
  expect(one.need).toBe(Math.ceil((PLAN_V7.flatMap((d) => d.meals.flatMap((m) => m.items)).filter(([n]) => n === 'Banane').reduce((a, [, g]) => a + g, 0) + 120 - 120) / 120));
  expect(ref.need).toBeGreaterThanOrEqual(one.need);
});

test('imprévu au dîner avec rééquilibrage : huile puis féculents des repas suivants, protéines intactes', () => {
  const day = PLAN_V7[0];
  const r = applyImprevu(day, day, 2, [{ n: 'Pâtes carbonara', k: 950 }], true, 2450);
  expect(r.day.meals[2].imp).toBe(950);
  expect(r.day.meals[2].items).toEqual([]);
  expect(r.lines[0]).toMatch(/huile/);
  expect(r.day.meals[0]).toEqual(day.meals[0]); // les repas d'avant ne bougent pas
  const prot = (m: number) => r.day.meals[m].items.filter(([n]) => FOODS[n]?.family === 'prot');
  expect(prot(4)).toEqual(day.meals[4].items.filter(([n]) => FOODS[n]?.family === 'prot'));
  r.day.meals[4].items.filter(([n]) => FOODS[n]?.family === 'fec').forEach(([n, g]) => {
    const was = day.meals[4].items.find(([x]) => x === n)![1];
    expect(g).toBeGreaterThanOrEqual(Math.round(was * 0.4 / 5) * 5);
  });
  expect(r.left).toBeGreaterThan(0); // 950 kcal ne se compensent pas entièrement
});
test('imprévu au dernier repas : on rééquilibre les repas précédents ; annulation', () => {
  const day = PLAN_V7[0];
  const r = applyImprevu(day, day, 4, [{ n: 'Resto', k: 900 }], true, 2450);
  expect(r.lines.length).toBeGreaterThan(0);
  expect(r.day.meals[3]).not.toEqual(day.meals[3]); // les repas précédents compensent
  expect(dayTotals(r.day).k).toBeLessThan(dayTotals(day).k - 525 + 900);
  expect(cancelImprevu(r.day, 4)).toEqual(day); // tous les repas réduits reviennent
  const again = applyImprevu(r.day, day, 4, [{ n: 'Bière', k: 100 }], false, 2450);
  expect(again.day.meals[4].orig).toEqual(day.meals[4]);
});
test('imprévu puis « toujours » ailleurs : l’imprévu reste limité au jour', () => {
  const s0 = initialState();
  const imp = applyImprevu(effectiveDay(s0, lun), effectiveDay(s0, lun), 2, [{ n: 'Pizza', k: 900 }], false, 2450).day;
  const s1 = applyChange(s0, lun, () => ({ day: imp }), 'today').state;
  const s2 = applyChange(s1, lun, setGrams(0, 'Muesli', 40), 'always').state;
  expect(effectiveDay(s2, lun).meals[2].imp).toBe(900);
  expect(s2.plan[0].meals[2].imp).toBeUndefined();
  expect(effectiveDay(s2, new Date(2026, 11, 21)).meals[0].items.find(([n]) => n === 'Muesli')![1]).toBe(40);
});

test('varier : 3 propositions différentes, sans exclus', () => {
  const v = variants(PLAN_V7[0].meals[2], 0, ['Saumon']);
  expect(v.length).toBeGreaterThan(1);
  expect(new Set(v.map((x) => x.items.map(([n]) => n).join())).size).toBe(v.length);
  v.forEach((x) => expect(x.items.some(([n]) => n === 'Saumon')).toBe(false));
});

test('bilan : les 4 règles', () => {
  const ses = defaultSessions(PLAN_V7);
  const last = { date: '2026-12-01', w: 74, t: 82 };
  expect(analyse(74, 82, 'baisse', last, ses, PLAN_V7)).toMatchObject({ sign: 1, days: [2, 4] });
  expect(analyse(74, 82.6, 'stable', last, ses, PLAN_V7)).toMatchObject({ sign: -1, days: [0, 3, 5] });
  expect(analyse(72.8, 82, 'stable', last, ses, PLAN_V7)).toMatchObject({ sign: 1, days: [0, 3, 5] });
  expect(analyse(73.7, 81.8, 'stable', last, ses, PLAN_V7).sign).toBe(0);
  const next = applyAdvice(PLAN_V7, { text: '', sign: 1, days: [0] });
  expect(dayTotals(next[0]).k - dayTotals(PLAN_V7[0]).k).toBeGreaterThan(80);
  expect(dayTotals(next[0]).k - dayTotals(PLAN_V7[0]).k).toBeLessThan(120);
});

test('aliments : famille devinée, Open Food Facts, aliment perso dans les totaux', () => {
  expect(guessFamily(165, 31, 3.6)).toBe('prot');
  expect(guessFamily(884, 0, 100)).toBe('mg');
  expect(guessFamily(25, 1, 0.2)).toBe('leg');
  expect(guessFamily(350, 12, 2)).toBe('fec');
  const off = offToFood({ product_name: 'Skyr nature', brands: 'Danone', nutriments: { 'energy-kcal_100g': 57, proteins_100g: 10, fat_100g: 0.2, carbohydrates_100g: 3.6 } })!;
  expect(off.name).toBe('Skyr nature (Danone)');
  expect(off.food.family).toBe('prot');
  expect(offToFood({ product_name: 'Sans valeurs', nutriments: {} })).toBeNull();
  setCustomFoods({ 'Mon granola': { kcal: 450, p: 10, l: 18, g: 60, family: 'fec', fat: 0, state: 'tel quel' } });
  expect(dayTotals({ name: 'x', type: 'Repos', meals: [{ name: 'm', items: [['Mon granola', 100]] }] }).k).toBe(450);
  setCustomFoods({});
  expect(FOODS['Mon granola']).toBeUndefined();
});

test('relecture : modifier un imprévu garde les autres changements du jour', () => {
  const day = structuredClone(PLAN_V7[0]);
  day.meals[0].items[0][1] = 30; // un changement « aujourd'hui »
  const a = applyImprevu(day, PLAN_V7[0], 4, [{ n: 'Resto', k: 900 }], true, 2450).day;
  const b = applyImprevu(a, PLAN_V7[0], 2, [{ n: 'Snack', k: 300 }], false, 2450).day;
  const c = applyImprevu(b, PLAN_V7[0], 4, [{ n: 'Resto', k: 500 }], false, 2450).day;
  expect(c.meals[0].items[0][1]).toBe(30);
  expect(c.meals[2].imp).toBe(300);
  expect(c.meals[4].orig).toEqual(PLAN_V7[0].meals[4]);
});

test('relecture : annuler un imprévu garde un repas changé depuis', () => {
  const day = PLAN_V7[0];
  const a = applyImprevu(day, day, 4, [{ n: 'Resto', k: 900 }], true, 2450).day;
  a.meals[3].items[0][1] = 999;
  expect(cancelImprevu(a, 4).meals[3].items[0][1]).toBe(999);
});
