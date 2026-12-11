import { expect, test } from 'vitest';
import { currentMealIndex, isoDate, mealTime, parseGrams, weekdayIndex } from '../../src/core/dates';
import { PLAN_V7 } from '../../src/core/foods';

test('weekdayIndex : lundi = 0, dimanche = 6', () => {
  expect(weekdayIndex(new Date(2026, 11, 14))).toBe(0);
  expect(weekdayIndex(new Date(2026, 11, 20))).toBe(6);
});
test('isoDate en heure locale', () => {
  expect(isoDate(new Date(2026, 11, 14, 23, 59))).toBe('2026-12-14');
  expect(isoDate(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
});
test('mealTime', () => {
  expect(mealTime('Déjeuner (7 h)')).toBe(420);
  expect(mealTime('Après séance (15 h 15)')).toBe(915);
  expect(mealTime('Pré-séance 15 h–15 h 30')).toBe(900);
  expect(mealTime('Cheat meal (12 h 30)')).toBe(750);
  expect(mealTime('Dîner (midi)')).toBe(750);
  expect(mealTime('Souper (après séance)')).toBe(1170);
  expect(mealTime('Souper léger')).toBe(1170);
});
test('currentMealIndex', () => {
  const lun = PLAN_V7[0];
  expect(currentMealIndex(lun, new Date(2026, 11, 14, 6))).toBe(0);
  expect(currentMealIndex(lun, new Date(2026, 11, 14, 9, 45))).toBe(1);
  expect(currentMealIndex(lun, new Date(2026, 11, 14, 12, 10))).toBe(2);
  expect(currentMealIndex(lun, new Date(2026, 11, 14, 22))).toBe(4);
});
test('parseGrams', () => {
  expect(parseGrams('12,5', 50)).toBe(12.5);
  expect(parseGrams('12.5', 50)).toBe(12.5);
  expect(parseGrams(' 80 g', 50)).toBe(80);
  expect(parseGrams('', 50)).toBe(50);
  expect(parseGrams('0', 50)).toBe(50);
  expect(parseGrams('-3', 50)).toBe(50);
  expect(parseGrams('abc', 50)).toBe(50);
  expect(parseGrams('99999', 50)).toBe(2000);
});
