import { expect, test } from 'vitest';
import { PLAN_V7 } from '../../src/core/foods';
import { applyEdit, effectiveDay, exportJson, importJson, initialState, load, resetToV7, save, setRace } from '../../src/core/store';

const lun = new Date(2026, 11, 14, 9);
const lunSuivant = new Date(2026, 11, 21, 9);

function memStorage(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } };
}
const brokenStorage = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('quota'); } } as unknown as Storage;

function edited(s = initialState(), date = lun) {
  const d = structuredClone(effectiveDay(s, date));
  d.meals[0].items[0][1] = 999;
  return d;
}

test('aujourd’hui seulement : le plan ne bouge pas, la semaine suivante non plus', () => {
  const s1 = applyEdit(initialState(), lun, edited(), 'today');
  expect(effectiveDay(s1, lun).meals[0].items[0][1]).toBe(999);
  expect(s1.plan[0].meals[0].items[0][1]).not.toBe(999);
  expect(effectiveDay(s1, lunSuivant).meals[0].items[0][1]).not.toBe(999);
});
test('toujours : tous les lundis', () => {
  const s1 = applyEdit(initialState(), lun, edited(), 'always');
  expect(effectiveDay(s1, lunSuivant).meals[0].items[0][1]).toBe(999);
  expect(effectiveDay(s1, new Date(2026, 11, 15)).meals[0].items[0][1]).not.toBe(999);
});
test('toujours après aujourd’hui : l’override du jour disparaît', () => {
  const s1 = applyEdit(initialState(), lun, edited(), 'today');
  const d = edited(s1); d.meals[0].items[0][1] = 111;
  const s2 = applyEdit(s1, lun, d, 'always');
  expect(Object.keys(s2.overrides)).toEqual([]);
  expect(effectiveDay(s2, lun).meals[0].items[0][1]).toBe(111);
});
test('le plan v7 d’origine n’est jamais modifié', () => {
  const before = JSON.stringify(PLAN_V7);
  applyEdit(initialState(), lun, edited(), 'always');
  expect(JSON.stringify(PLAN_V7)).toBe(before);
});
test('les overrides de plus de 7 jours sont purgés', () => {
  const s1 = applyEdit(initialState(), new Date(2026, 11, 1, 9), edited(initialState(), new Date(2026, 11, 1)), 'today');
  const s2 = applyEdit(s1, lun, edited(s1), 'today');
  expect(Object.keys(s2.overrides)).toEqual(['2026-12-14']);
});
test('sauvegarde puis rechargement', () => {
  const st = memStorage();
  const s1 = applyEdit(initialState(), lun, edited(), 'always');
  expect(save(s1, st)).toBe(true);
  const r = load(st);
  expect(r.storageOk).toBe(true);
  expect(r.state).toEqual(s1);
});
test('stockage cassé : save → false, load → état initial + storageOk false', () => {
  expect(save(initialState(), brokenStorage)).toBe(false);
  const r = load(brokenStorage);
  expect(r.storageOk).toBe(false);
  expect(r.state).toEqual(initialState());
});
test('stockage contenant n’importe quoi : état initial, sans planter', () => {
  const st = memStorage(); st.setItem('monplan.v1', '{pas du json');
  expect(load(st).state).toEqual(initialState());
});
test('import invalide : refusé, message clair', () => {
  expect(importJson('{"foo":1}')).toEqual({ ok: false, error: 'Ce fichier n’est pas une sauvegarde Mon plan.' });
  expect(importJson('pas du json').ok).toBe(false);
  const bad = JSON.parse(exportJson(initialState())); bad.plan[0].meals[0].items[0] = ['Banane', 'beaucoup'];
  expect(importJson(JSON.stringify(bad)).ok).toBe(false);
});
test('import d’une version inconnue : refusé', () => {
  const r = importJson(JSON.stringify({ ...initialState(), version: 3 }));
  expect(r).toEqual({ ok: false, error: 'Cette sauvegarde vient d’une autre version de l’app.' });
});
test('aller-retour export → import identique', () => {
  const s = applyEdit(initialState(), lun, edited(), 'today');
  const r = importJson(exportJson(s));
  expect(r.ok && r.state).toEqual(s);
});
test('resetToV7 garde les objectifs et le thème', () => {
  const s = { ...applyEdit(initialState(), lun, edited(), 'always'), goals: { ...initialState().goals, p: 150 }, theme: 'dark' as const };
  const r = resetToV7(s);
  expect(r.plan).toEqual(PLAN_V7);
  expect(r.overrides).toEqual({});
  expect(r.goals.p).toBe(150);
  expect(r.theme).toBe('dark');
});

import { applyChange } from '../../src/core/store';
import { setGrams } from '../../src/core/changes';

test('toujours après aujourd’hui : le changement du jour reste limité au jour', () => {
  const s1 = applyChange(initialState(), lun, setGrams(0, 'Banane', 60), 'today').state;
  const s2 = applyChange(s1, lun, setGrams(0, 'Muesli', 40), 'always').state;
  const today = effectiveDay(s2, lun).meals[0].items;
  expect(today.find(([n]) => n === 'Banane')![1]).toBe(60);
  expect(today.find(([n]) => n === 'Muesli')![1]).toBe(40);
  const next = effectiveDay(s2, lunSuivant).meals[0].items;
  expect(next.find(([n]) => n === 'Banane')![1]).toBe(120);
  expect(next.find(([n]) => n === 'Muesli')![1]).toBe(40);
});

test('toujours sur un aliment absent du plan : planChanged false', () => {
  const s1 = applyChange(initialState(), lun, setGrams(0, 'Banane', 60), 'today').state;
  const add = (d: import('../../src/core/types').Day) => { const n = structuredClone(d); n.meals[0].items.push(['Kiwi', 80]); return { day: n }; };
  const s2 = applyChange(s1, lun, add, 'today').state;
  const r = applyChange(s2, lun, setGrams(0, 'Kiwi', 100), 'always');
  expect(r.planChanged).toBe(false);
  expect(applyChange(s1, lun, setGrams(0, 'Muesli', 40), 'always').planChanged).toBe(true);
});
test('import : objectifs invalides remplacés par les valeurs par défaut', () => {
  const bad = JSON.parse(exportJson(initialState())); bad.goals = { limit: null, p: 'beaucoup', lmin: -3, lmax: 80 };
  const r = importJson(JSON.stringify(bad));
  expect(r.ok && r.state.goals).toEqual({ ...initialState().goals, lmax: 80 });
});
test('données illisibles : copie conservée et signalée', () => {
  const st = memStorage(); st.setItem('monplan.v1', '{abîmé');
  const r = load(st);
  expect(r.recovered).toBe(true);
  expect(st.getItem('monplan.v1.illisible')).toBe('{abîmé');
  expect(load(memStorage()).recovered).toBe(false);
});

test('sauvegarde v1 (jalon 1) : migrée en v2 sans perte', () => {
  const v1 = { version: 1, plan: initialState().plan, overrides: {}, goals: { ...initialState().goals, p: 150 }, theme: 'dark' };
  v1.plan[0].meals[0].items[0][1] = 999;
  const r = importJson(JSON.stringify(v1));
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.state.version).toBe(2);
  expect(r.state.plan[0].meals[0].items[0][1]).toBe(999);
  expect(r.state.goals.p).toBe(150);
  expect(r.state.theme).toBe('dark');
  expect(r.state.sessions[2]).toEqual({ on: true, type: 'WOD', time: 17 * 60 });
  expect(r.state.supps.length).toBe(6);
  expect(r.state.excl).toContain('Truite');
});

test('relecture : import, éléments abîmés remplacés ou écartés', () => {
  const s = initialState();
  const bad = { ...s, sessions: Array(7).fill(null), favs: [{ name: 'x' }], customFoods: { Z: { kcal: 'a' } }, supps: [null] };
  const r = importJson(JSON.stringify(bad));
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.state.sessions.every((x) => typeof x.on === 'boolean')).toBe(true);
  expect(r.state.favs).toEqual([]);
  expect(r.state.customFoods).toEqual({});
  expect(r.state.supps).toEqual([]);
});

test('relecture : déplacer la course retire les journées adaptées de l’ancienne fenêtre', () => {
  const s = { ...initialState(), race: { date: '2026-12-19', time: 660 } };
  s.overrides = { '2026-12-18': structuredClone(s.plan[4]), '2026-12-10': structuredClone(s.plan[3]) };
  const moved = setRace(s, null);
  expect(moved.race).toBeNull();
  expect(Object.keys(moved.overrides)).toEqual(['2026-12-10']);
  expect(setRace(s, { date: '2026-12-19', time: 600 }).overrides).toEqual(s.overrides);
});
