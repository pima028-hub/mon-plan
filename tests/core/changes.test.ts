import { expect, test } from 'vitest';
import { addItem, removeItem, setGrams, swap } from '../../src/core/changes';
import { PLAN_V7 } from '../../src/core/foods';

const lundi = () => structuredClone(PLAN_V7[0]);

test('setGrams par nom', () => {
  expect(setGrams(0, 'Banane', 60)(lundi()).day.meals[0].items.find(([n]) => n === 'Banane')![1]).toBe(60);
});
test('aliment absent : journée inchangée', () => {
  const d = lundi();
  expect(setGrams(0, 'Inconnu', 60)(d).day).toEqual(d);
  expect(removeItem(0, 'Inconnu')(d).day).toEqual(d);
  expect(swap(0, 'Inconnu', 'Banane', 50)(d).note).toBeUndefined();
});
test('add / remove', () => {
  const d = addItem(1, 'Banane', 120)(lundi()).day;
  expect(d.meals[1].items.at(-1)).toEqual(['Banane', 120]);
  expect(removeItem(1, 'Banane')(d).day.meals[1].items.some(([n]) => n === 'Banane')).toBe(false);
});
test('swap avec protéine grasse : huile ajustée et note', () => {
  const r = swap(4, 'Cabillaud / colin', 'Saumon', 140)(lundi());
  expect(r.day.meals[4].items[0]).toEqual(['Saumon', 140]);
  expect(r.note).toBe('Huile ajustée : 10 → 5 g');
});
test('l’entrée n’est jamais modifiée', () => {
  const d = lundi(); const before = JSON.stringify(d);
  setGrams(0, 'Banane', 60)(d); addItem(0, 'Banane', 1)(d); removeItem(0, 'Banane')(d); swap(4, 'Cabillaud / colin', 'Saumon', 140)(d);
  expect(JSON.stringify(d)).toBe(before);
});

test('même aliment deux fois : l’index désigne la bonne ligne', () => {
  const d = addItem(1, 'Banane', 120)(addItem(1, 'Banane', 80)(lundi()).day).day;
  const last = d.meals[1].items.length - 1;
  const r = setGrams(1, 'Banane', 50, last)(d).day;
  expect(r.meals[1].items[last]).toEqual(['Banane', 50]);
  expect(r.meals[1].items[last - 1]).toEqual(['Banane', 80]);
  expect(removeItem(1, 'Banane', last)(d).day.meals[1].items.filter(([n]) => n === 'Banane')).toEqual([['Banane', 80]]);
});
test('index périmé : on retombe sur le nom', () => {
  expect(setGrams(0, 'Banane', 60, 0)(lundi()).day.meals[0].items.find(([n]) => n === 'Banane')![1]).toBe(60);
});
