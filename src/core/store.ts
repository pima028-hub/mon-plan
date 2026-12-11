import type { Change } from './changes';
import { isoDate, weekdayIndex } from './dates';
import { PLAN_V7 } from './foods';
import { DEFAULT_GOALS } from './goals';
import type { AppState, Day } from './types';

export const STORAGE_KEY = 'monplan.v1';
const KEEP_DAYS = 7;

export function initialState(): AppState {
  return { version: 1, plan: structuredClone(PLAN_V7), overrides: {}, goals: { ...DEFAULT_GOALS }, theme: 'auto' };
}

export function effectiveDay(s: AppState, date: Date): Day {
  return s.overrides[isoDate(date)] ?? s.plan[weekdayIndex(date)];
}

function purge(overrides: Record<string, Day>, date: Date): Record<string, Day> {
  const limit = new Date(date.getFullYear(), date.getMonth(), date.getDate() - KEEP_DAYS);
  const min = isoDate(limit);
  return Object.fromEntries(Object.entries(overrides).filter(([k]) => k >= min));
}

/** Applique une journée modifiée, pour ce jour seulement ou pour tous les mêmes jours de la semaine. */
export function applyEdit(s: AppState, date: Date, day: Day, scope: 'today' | 'always'): AppState {
  const key = isoDate(date);
  const overrides = purge({ ...s.overrides }, date);
  if (scope === 'today') {
    overrides[key] = structuredClone(day);
    return { ...s, overrides };
  }
  delete overrides[key];
  const plan = s.plan.slice();
  plan[weekdayIndex(date)] = structuredClone(day);
  return { ...s, plan, overrides };
}

/**
 * Applique un changement. « today » : seulement sur la journée du jour.
 * « always » : sur le plan de la semaine, et aussi sur la journée du jour si elle a déjà
 * des changements « aujourd'hui seulement » (qui restent limités au jour).
 */
export function applyChange(s: AppState, date: Date, change: Change, scope: 'today' | 'always'): { state: AppState; note?: string; planChanged: boolean } {
  const key = isoDate(date);
  const overrides = purge({ ...s.overrides }, date);
  if (scope === 'today') {
    const r = change(effectiveDay(s, date));
    overrides[key] = r.day;
    return { state: { ...s, overrides }, note: r.note, planChanged: false };
  }
  const wd = weekdayIndex(date);
  const r = change(s.plan[wd]);
  const planChanged = r.day !== s.plan[wd];
  const plan = s.plan.slice();
  plan[wd] = r.day;
  let note = r.note;
  if (overrides[key]) {
    const o = change(overrides[key]);
    overrides[key] = o.day;
    note = o.note ?? note;
  }
  return { state: { ...s, plan, overrides }, note, planChanged };
}

export function resetToV7(s: AppState): AppState {
  return { ...s, plan: structuredClone(PLAN_V7), overrides: {} };
}

const NOT_OURS = 'Ce fichier n’est pas une sauvegarde Mon plan.';

function validDay(d: unknown): d is Day {
  const x = d as Day;
  return !!x && typeof x.name === 'string' && typeof x.type === 'string' && Array.isArray(x.meals) &&
    x.meals.every((m) => !!m && typeof m.name === 'string' && Array.isArray(m.items) &&
      m.items.every((it) => Array.isArray(it) && typeof it[0] === 'string' && typeof it[1] === 'number' && Number.isFinite(it[1]) && it[1] >= 0));
}

export function exportJson(s: AppState): string {
  return JSON.stringify(s, null, 1);
}

export function importJson(text: string): { ok: true; state: AppState } | { ok: false; error: string } {
  let d: Partial<AppState>;
  try {
    d = JSON.parse(text);
  } catch {
    return { ok: false, error: NOT_OURS };
  }
  if (!d || typeof d !== 'object' || !('version' in d) || !('plan' in d)) return { ok: false, error: NOT_OURS };
  if (d.version !== 1) return { ok: false, error: 'Cette sauvegarde vient d’une autre version de l’app.' };
  if (!Array.isArray(d.plan) || d.plan.length !== 7 || !d.plan.every(validDay)) return { ok: false, error: 'Cette sauvegarde est abîmée : le plan est illisible.' };
  const overrides = d.overrides && typeof d.overrides === 'object' ? d.overrides : {};
  if (!Object.values(overrides).every(validDay)) return { ok: false, error: 'Cette sauvegarde est abîmée : le plan est illisible.' };
  const g = (d.goals ?? {}) as Record<string, unknown>;
  const goals = Object.fromEntries(Object.entries(DEFAULT_GOALS).map(([k, v]) => {
    const x = g[k];
    return [k, typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : v];
  })) as unknown as AppState['goals'];
  const theme = d.theme === 'light' || d.theme === 'dark' ? d.theme : 'auto';
  return { ok: true, state: { version: 1, plan: d.plan, overrides, goals, theme } };
}

export const UNREADABLE_KEY = 'monplan.v1.illisible';

/** `recovered` : des données enregistrées étaient illisibles ; une copie est gardée sous UNREADABLE_KEY. */
export function load(storage: Storage = globalThis.localStorage): { state: AppState; storageOk: boolean; recovered: boolean } {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { state: initialState(), storageOk: true, recovered: false };
    const r = importJson(raw);
    if (r.ok) return { state: r.state, storageOk: true, recovered: false };
    try { storage.setItem(UNREADABLE_KEY, raw); } catch { /* rien de plus à faire */ }
    return { state: initialState(), storageOk: true, recovered: true };
  } catch {
    return { state: initialState(), storageOk: false, recovered: false };
  }
}

export function save(s: AppState, storage: Storage = globalThis.localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
