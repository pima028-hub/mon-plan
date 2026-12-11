import type { Change } from './changes';
import { addDays, isoDate, weekdayIndex } from './dates';
import { EXCL, PLAN_V7 } from './foods';
import { DEFAULT_GOALS } from './goals';
import { isRaceLoad, raceDay, raceRole } from './race';
import { defaultSessions, isTrainingSession, sessionFor } from './session';
import { DEFAULT_SUPPS } from './supps';
import type { AppState, BilanEntry, Day, Fav, Food, Race, Session, Supp } from './types';

export const STORAGE_KEY = 'monplan.v1';
const KEEP_DAYS = 7;

export function initialState(): AppState {
  return {
    version: 2, plan: structuredClone(PLAN_V7), overrides: {}, goals: { ...DEFAULT_GOALS }, theme: 'auto',
    sessions: defaultSessions(PLAN_V7), sessOverrides: {}, race: null, excl: EXCL.slice(), customFoods: {},
    favs: [], supps: structuredClone(DEFAULT_SUPPS), home: {}, hist: [], lastExport: null,
  };
}

/** Le plan de la semaine pour cette date, adapté à la course s'il y en a une (sans les changements du jour). */
export function plannedDay(s: AppState, date: Date): Day {
  const base = s.plan[weekdayIndex(date)];
  const role = raceRole(date, s.race);
  return role ? raceDay(base, role, s.goals.limit).day : base;
}

/** Ce qui sera mangé à cette date : changements du jour, sinon le plan (adapté à la course). */
export function effectiveDay(s: AppState, date: Date): Day {
  return s.overrides[isoDate(date)] ?? plannedDay(s, date);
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
  return { ...s, plan: structuredClone(PLAN_V7), overrides: {}, sessions: defaultSessions(PLAN_V7), sessOverrides: {} };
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
  let d: Partial<Omit<AppState, 'version'>> & { version?: number };
  try {
    d = JSON.parse(text);
  } catch {
    return { ok: false, error: NOT_OURS };
  }
  if (!d || typeof d !== 'object' || !('version' in d) || !('plan' in d)) return { ok: false, error: NOT_OURS };
  if (d.version !== 1 && d.version !== 2) return { ok: false, error: 'Cette sauvegarde vient d’une autre version de l’app.' };
  if (!Array.isArray(d.plan) || d.plan.length !== 7 || !d.plan.every(validDay)) return { ok: false, error: 'Cette sauvegarde est abîmée : le plan est illisible.' };
  const overrides = d.overrides && typeof d.overrides === 'object' ? d.overrides : {};
  if (!Object.values(overrides).every(validDay)) return { ok: false, error: 'Cette sauvegarde est abîmée : le plan est illisible.' };
  const g = (d.goals ?? {}) as Record<string, unknown>;
  const goals = Object.fromEntries(Object.entries(DEFAULT_GOALS).map(([k, v]) => {
    const x = g[k];
    return [k, typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : v];
  })) as unknown as AppState['goals'];
  const theme = d.theme === 'light' || d.theme === 'dark' ? d.theme : 'auto';
  const base = initialState();
  const arr = <T,>(x: unknown, fb: T[]): T[] => (Array.isArray(x) ? (x as T[]) : fb);
  const obj = <T,>(x: unknown, fb: T): T => (x && typeof x === 'object' && !Array.isArray(x) ? (x as T) : fb);
  // Chaque élément est vérifié : un morceau abîmé est remplacé ou écarté, jamais gardé tel quel.
  const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const isSess = (x: unknown): x is Session => !!x && typeof x === 'object' && typeof (x as Session).on === 'boolean' && typeof (x as Session).type === 'string' && isNum((x as Session).time);
  const isItems = (x: unknown) => Array.isArray(x) && x.every((it) => Array.isArray(it) && typeof it[0] === 'string' && isNum(it[1]));
  const isFood = (f: unknown) => !!f && typeof f === 'object' && ['kcal', 'p', 'l', 'g'].every((k) => isNum((f as Record<string, unknown>)[k])) && typeof (f as Food).family === 'string' && typeof (f as Food).state === 'string';
  const isSupp = (x: unknown) => !!x && typeof x === 'object' && ['id', 'n', 'unit', 'freq', 'when'].every((k) => typeof (x as Record<string, unknown>)[k] === 'string') && isNum((x as Supp).dose) && typeof (x as Supp).on === 'boolean';
  const defSess = defaultSessions(d.plan);
  const rawSess = arr<unknown>(d.sessions, []);
  const sessions = defSess.map((def, i) => (rawSess.length === 7 && isSess(rawSess[i]) ? rawSess[i] as Session : def));
  const state: AppState = {
    version: 2, plan: d.plan, overrides, goals, theme,
    sessions,
    sessOverrides: Object.fromEntries(Object.entries(obj<Record<string, unknown>>(d.sessOverrides, {})).filter(([, v]) => isSess(v))) as Record<string, Session>,
    race: d.race && typeof d.race.date === 'string' && isNum(d.race.time) ? d.race : null,
    excl: arr<unknown>(d.excl, base.excl).filter((x): x is string => typeof x === 'string'),
    customFoods: Object.fromEntries(Object.entries(obj<Record<string, unknown>>(d.customFoods, {})).filter(([, f]) => isFood(f))) as Record<string, Food>,
    favs: arr<Fav>(d.favs, []).filter((f) => !!f && typeof f.name === 'string' && isItems(f.items)),
    supps: Array.isArray(d.supps) ? (d.supps as unknown[]).filter(isSupp) as Supp[] : base.supps,
    home: Object.fromEntries(Object.entries(obj<Record<string, unknown>>(d.home, {})).filter(([, v]) => isNum(v))) as Record<string, number>,
    hist: arr<BilanEntry>(d.hist, []).filter((h) => !!h && typeof h.date === 'string' && isNum(h.w)),
    lastExport: typeof d.lastExport === 'string' ? d.lastExport : null,
  };
  return { ok: true, state };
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

/** Séance changée pour ce jour seulement, ou pour tous les mêmes jours de la semaine. */
export function setSession(s: AppState, date: Date, sess: Session, scope: 'today' | 'always'): AppState {
  const key = isoDate(date);
  const sessOverrides = { ...s.sessOverrides };
  if (scope === 'today') return { ...s, sessOverrides: { ...sessOverrides, [key]: sess } };
  delete sessOverrides[key];
  const sessions = s.sessions.slice();
  sessions[weekdayIndex(date)] = sess;
  return { ...s, sessions, sessOverrides };
}

/** Contexte de contrôle des objectifs pour une date : séance et charge de course. */
export function dayContext(s: AppState, date: Date): { training: boolean; raceLoad: boolean } {
  return { training: isTrainingSession(sessionFor(s, date)), raceLoad: isRaceLoad(raceRole(date, s.race)) };
}

/**
 * Pose, déplace ou supprime la course. Les journées « ce jour seulement » de l'ancienne fenêtre
 * (J-2 à J+1) avaient été enregistrées adaptées à la course : elles sont retirées si la date change.
 */
export function setRace(s: AppState, race: Race | null): AppState {
  const old = s.race;
  if (!old || old.date === race?.date) return { ...s, race };
  const d0 = new Date(`${old.date}T12:00`);
  const overrides = { ...s.overrides };
  for (let k = -2; k <= 1; k++) delete overrides[isoDate(addDays(d0, k))];
  return { ...s, race, overrides };
}
