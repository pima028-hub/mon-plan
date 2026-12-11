import { describe, expect, test } from 'vitest';
import { EXCL, FOODS, PLAN_V7 } from '../../src/core/foods';
import { dayTotals, mealTotals } from '../../src/core/nutrition';

describe('totaux', () => {
  test('chaque jour v7 égale l’Excel à ±1 kcal', () => {
    const xl = [2141, 2199, 2427, 2181, 2361, 2126, 2172];
    PLAN_V7.forEach((d, i) => {
      const t = dayTotals(d);
      expect(Math.abs(t.k + t.cheat - xl[i])).toBeLessThanOrEqual(1);
    });
  });
  test('macros du mercredi = Excel à ±1 g', () => {
    const t = dayTotals(PLAN_V7[2]);
    expect(Math.abs(t.p - 157)).toBeLessThanOrEqual(1);
    expect(Math.abs(t.l - 60)).toBeLessThanOrEqual(1);
    expect(Math.abs(t.c - 300)).toBeLessThanOrEqual(1);
  });
  test('aliment inconnu : 0 et signalé, jamais NaN', () => {
    const t = mealTotals({ name: 'x', items: [['Inconnu', 100], ['Banane', 120]] });
    expect(Number.isNaN(t.k)).toBe(false);
    expect(t.k).toBeGreaterThan(0);
    expect(t.unknown).toEqual(['Inconnu']);
  });
  test('aucun aliment exclu dans la table', () => {
    EXCL.forEach((n) => expect(Object.keys(FOODS).some((f) => f.includes(n))).toBe(false));
  });
  test('7 jours, lundi en premier, cheat meal de 1 000 kcal le dimanche', () => {
    expect(PLAN_V7.map((d) => d.name)).toEqual(['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']);
    expect(dayTotals(PLAN_V7[6]).cheat).toBe(1000);
  });
});
