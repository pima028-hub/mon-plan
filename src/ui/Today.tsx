import { useEffect, useState } from 'preact/hooks';
import { currentMealIndex, weekdayIndex } from '../core/dates';
import { checkDay, suggestFix } from '../core/goals';
import { effectiveDay } from '../core/store';
import { setGrams, type Change } from '../core/changes';
import type { AppState } from '../core/types';
import { fr, kcal, shortType } from './format';
import { ItemSheet, type Scope } from './ItemSheet';
import { MealCard } from './MealCard';

interface Props {
  state: AppState;
  now: Date;
  onEdit: (date: Date, change: Change, scope: Scope, message?: string) => void;
}

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

export function Today({ state, now, onEdit }: Props) {
  const todayIdx = weekdayIndex(now);
  const [sel, setSel] = useState(todayIdx);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [sheet, setSheet] = useState<{ mi: number; ii: number | null } | null>(null);

  // Nouveau jour (minuit passé, app revenue au premier plan) : revenir sur aujourd'hui.
  useEffect(() => { setSel(todayIdx); setOpen({}); setSheet(null); }, [todayIdx, now.toDateString()]);

  const isToday = sel === todayIdx;
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + sel - todayIdx, 12);
  // Un autre jour montre le plan de la semaine : les changements « aujourd'hui seulement » ne valent que pour aujourd'hui.
  const day = isToday ? effectiveDay(state, date) : state.plan[sel];
  const ck = checkDay(day, state.goals);
  const fix = suggestFix(day, state.goals.limit);
  const t = ck.totals;
  const nowMeal = isToday ? currentMealIndex(day, now) : -1;
  const isOpen = (i: number) => open[i] ?? i === (isToday ? nowMeal : 0);
  const color = ck.over ? 'var(--warn)' : 'var(--ok2)';
  const pct = Math.min(100, (t.k / state.goals.limit) * 100);
  const macro = (val: number, label: string, ok: boolean, sub: string) => (
    <div>
      <b class={ok ? '' : 'warn'}>{fr(Math.round(val))} g</b>
      <span>{label}</span>
      <i class={ok ? '' : 'warn'}>{sub}</i>
    </div>
  );

  return (
    <div class="page">
      <header>
        <div class="kicker">{isToday ? "Aujourd'hui" : 'Plan du'}</div>
        <h1>{NAMES[sel]}</h1>
        <div class="sess">{shortType(day.type)}</div>
      </header>

      <nav class="chips" aria-label="Jours">
        {LETTERS.map((l, i) => (
          <button key={i} aria-label={NAMES[i]} aria-pressed={i === sel} class={`chip ${i === sel ? 'on' : ''} ${i === todayIdx ? 'today' : ''}`} onClick={() => { setSel(i); setOpen({}); }}>{l}</button>
        ))}
      </nav>

      <section class="card" aria-label="Total du jour">
        <div class="row">
          <div class="total" style={{ color }} data-testid="total">{kcal(t.k)} <small>kcal</small></div>
          <div class="muted">{ck.skip ? '+ cheat meal' : `limite ${kcal(state.goals.limit)}`}</div>
        </div>
        <div class="bar"><div style={{ width: `${pct}%`, background: color }} /></div>
        <div class="macros">
          {macro(t.p, 'Protéines', ck.pOk, `≥ ${state.goals.p} g`)}
          {macro(t.l, 'Lipides', ck.lOk, `${state.goals.lmin}–${state.goals.lmax} g`)}
          {macro(t.c, 'Glucides', ck.gOk, ck.skip ? 'non contrôlé' : `≈ ${ck.gTarget} g`)}
        </div>
        {t.cheat > 0 && <div class="muted" style={{ textAlign: 'center', marginTop: 10 }}>+ cheat meal {kcal(t.cheat)} kcal (hors garde-fou)</div>}
        {t.unknown.length > 0 && <div class="muted warn" style={{ marginTop: 10 }}>Valeurs inconnues : {t.unknown.join(', ')}</div>}
      </section>

      {ck.over && (
        <div class="banner" role="alert">
          <div>Au-dessus de {kcal(state.goals.limit)} kcal.{fix ? ` Suggestion : ${fix.text}.` : ' Réduis un féculent.'}</div>
          {fix && (
            <button onClick={() => onEdit(date, setGrams(fix.mealIndex, fix.name, fix.newGrams, fix.itemIndex), isToday ? 'today' : 'always', `${fix.name} : ${fix.newGrams} g`)}>Appliquer</button>
          )}
        </div>
      )}

      {day.meals.map((m, i) => (
        <MealCard key={i} meal={m} open={isOpen(i)} now={i === nowMeal}
          onToggle={() => setOpen({ ...open, [i]: !isOpen(i) })}
          onItem={(ii) => setSheet({ mi: i, ii })}
          onAdd={() => setSheet({ mi: i, ii: null })} />
      ))}

      {sheet && (
        <ItemSheet day={day} mealIndex={sheet.mi} itemIndex={sheet.ii} isToday={isToday}
          onClose={() => setSheet(null)}
          onApply={(c, scope, msg) => { setSheet(null); onEdit(date, c, scope, msg); }} />
      )}
    </div>
  );
}
