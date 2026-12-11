import { expect, test } from 'vitest';
import { FOODS } from '../../src/core/foods';
import { candidates, isoGrams, rnd, swapItem } from '../../src/core/swap';
import type { Item } from '../../src/core/types';

test('PDT 250 g (185 kcal) → pâtes complètes 55 g (52,9 arrondi)', () => {
  expect(isoGrams('Pommes de terre / grenailles', 250, 'Pâtes complètes')).toBe(55);
});
test('poulet 110 g → saumon : protéines égales', () => {
  const g = isoGrams('Filet de poulet', 110, 'Saumon');
  expect(Math.abs(g * FOODS['Saumon'].p - 110 * FOODS['Filet de poulet'].p) / 100).toBeLessThan(2.5);
});
test('légume → légume : même poids', () => {
  expect(isoGrams('Haricots verts', 200, 'Courgette')).toBe(200);
});
test('rnd', () => {
  expect(rnd(2)).toBe(5);
  expect(rnd(47)).toBe(45);
  expect(rnd(234)).toBe(230);
});
test('candidats : même famille, sans exclus ni lui-même', () => {
  const c = candidates('Filet de poulet');
  expect(c.length).toBeGreaterThan(3);
  expect(c).not.toContain('Filet de poulet');
  c.forEach((n) => expect(FOODS[n].family).toBe('prot'));
  expect(c.some((n) => /Truite|Maquereau|Hareng|Sardines/.test(n))).toBe(false);
});
test('protéine grasse : −5 g d’huile + note', () => {
  const m = { name: 'Dîner', items: [['Filet de poulet', 110], ["Huile d'olive", 10]] as Item[] };
  const r = swapItem(m, 0, 'Saumon');
  expect(r.meal.items[0][0]).toBe('Saumon');
  expect(r.meal.items[1][1]).toBe(5);
  expect(r.oilNote).toBe('Huile ajustée : 10 → 5 g');
  expect(m.items[1][1]).toBe(10); // l'original n'est pas modifié
});
test('protéine grasse → protéine grasse : pas de nouvel ajustement', () => {
  const m = { name: 'x', items: [['Saumon', 100], ["Huile d'olive", 10]] as Item[] };
  expect(swapItem(m, 0, 'Bœuf haché 15 %').oilNote).toBeUndefined();
});
test('protéine grasse sans huile : aucune note', () => {
  expect(swapItem({ name: 'x', items: [['Filet de poulet', 110]] }, 0, 'Saumon').oilNote).toBeUndefined();
});
test('huile à 5 g : descend à 0, jamais en dessous', () => {
  const r = swapItem({ name: 'x', items: [['Filet de poulet', 110], ["Huile d'olive", 5]] }, 0, 'Saumon');
  expect(r.meal.items[1][1]).toBe(0);
});
test('grammes imposés respectés', () => {
  expect(swapItem({ name: 'x', items: [['Riz complet', 60]] }, 0, 'Riz blanc / basmati', 70).meal.items[0]).toEqual(['Riz blanc / basmati', 70]);
});
