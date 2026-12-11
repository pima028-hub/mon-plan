import { isoDate, weekdayIndex } from './dates';
import type { AppState, Day, Session } from './types';

export const SESSION_TYPES = ['WOD', 'HYROX', 'WYS BODY', 'Team WOD', 'Course', 'Autre'];
const HIGH = ['WOD', 'HYROX', 'Team WOD', 'Course', 'Course HYROX'];

/** « WOD 17 h » → séance WOD à 17:00 ; « Repos » → pas de séance. */
export function parseSession(type: string): Session {
  const r = /^(.*?)\s(\d+)\sh(?:\s(\d{2}))?/.exec(type);
  if (!r) return { on: false, type: 'WOD', time: 17 * 60 };
  return { on: true, type: r[1].trim(), time: Number(r[2]) * 60 + (r[3] ? Number(r[3]) : 0) };
}

export const defaultSessions = (plan: Day[]): Session[] => plan.map((d) => parseSession(d.type));

export const isTrainingSession = (s: Session): boolean => s.on && HIGH.includes(s.type);

export const hhmm = (m: number): string => `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;

export function sessionFor(s: AppState, date: Date): Session {
  const key = isoDate(date);
  if (s.race && s.race.date === key && !s.sessOverrides[key]) return { on: true, type: 'Course HYROX', time: s.race.time };
  return s.sessOverrides[key] ?? s.sessions[weekdayIndex(date)];
}

export const hasCheat = (day: Day): boolean => day.meals.some((m) => (m.cheat ?? 0) > 0);

export function sessionLabel(sess: Session, day: Day): string {
  return (sess.on ? `${sess.type} · ${hhmm(sess.time)}` : 'Repos') + (hasCheat(day) ? ' + cheat meal' : '');
}
