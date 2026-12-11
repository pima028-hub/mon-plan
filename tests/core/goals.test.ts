import { expect, test } from 'vitest';
import { PLAN_V7 } from '../../src/core/foods';
import { checkDay, DEFAULT_GOALS, isTrainingType, suggestFix } from '../../src/core/goals';
import { dayTotals } from '../../src/core/nutrition';
import type { Day } from '../../src/core/types';

test('lundi à samedi v7 : sous la limite, aucune suggestion', () => {
  PLAN_V7.slice(0, 6).forEach((d) => {
    expect(checkDay(d, DEFAULT_GOALS).over).toBe(false);
    expect(suggestFix(d, DEFAULT_GOALS.limit)).toBeNull();
  });
});
test('mercredi + 150 g de PDT au souper : dépasse, la suggestion ramène sous 2 450', () => {
  const d: Day = structuredClone(PLAN_V7[2]);
  const souper = d.meals[4];
  const i = souper.items.findIndex(([n]) => n === 'Pommes de terre / grenailles');
  souper.items[i][1] += 150;
  expect(checkDay(d, DEFAULT_GOALS).over).toBe(true);
  const fx = suggestFix(d, DEFAULT_GOALS.limit)!;
  expect(fx).not.toBeNull();
  expect(fx.mealIndex).toBe(4);
  expect(fx.text).toMatch(/^−\d+ g de Pommes de terre \/ grenailles au Souper$/);
  d.meals[fx.mealIndex].items[fx.itemIndex][1] = fx.newGrams;
  expect(dayTotals(d).k).toBeLessThanOrEqual(2450);
});
test('objectif de glucides selon la séance', () => {
  expect(checkDay(PLAN_V7[1], DEFAULT_GOALS).gTarget).toBe(240); // mardi WYS BODY
  expect(checkDay(PLAN_V7[2], DEFAULT_GOALS).gTarget).toBe(300); // mercredi WOD
  expect(checkDay(PLAN_V7[4], DEFAULT_GOALS).gTarget).toBe(300); // vendredi HYROX
  expect(checkDay(PLAN_V7[0], DEFAULT_GOALS).gTarget).toBe(240); // lundi repos
});
test('isTrainingType', () => {
  expect(['WOD 17 h', 'HYROX 17 h', 'Team WOD 10 h', 'Course 9 h'].every(isTrainingType)).toBe(true);
  expect(['Repos', 'WYS BODY 14 h (hypertrophie)'].some(isTrainingType)).toBe(false);
});
test('v7 lundi à samedi : objectifs de macros respectés', () => {
  PLAN_V7.slice(0, 6).forEach((d) => {
    const c = checkDay(d, DEFAULT_GOALS);
    expect([d.name, c.pOk, c.lOk, c.gOk]).toEqual([d.name, true, true, true]);
  });
});
test('dimanche (cheat meal) : non contrôlé', () => {
  const c = checkDay(PLAN_V7[6], DEFAULT_GOALS);
  expect(c.skip).toBe(true);
  expect(c.over || !c.pOk || !c.lOk || !c.gOk).toBe(false);
});
test('dépassement sans féculent : pas de suggestion', () => {
  const d: Day = { name: 'x', type: 'Repos', meals: [{ name: 'Souper', items: [["Huile d'olive", 400]] }] };
  expect(suggestFix(d, 2450)).toBeNull();
});
