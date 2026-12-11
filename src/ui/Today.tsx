import { useEffect, useState } from 'preact/hooks';
import { replaceMeal, setGrams, type Change } from '../core/changes';
import { currentMealIndex, isoDate, weekdayIndex } from '../core/dates';
import { checkDay, shortMealName, suggestFix } from '../core/goals';
import { cancelImprevu } from '../core/imprevu';
import { mealTotals } from '../core/nutrition';
import { RACE_TEXT, raceDay, raceRole } from '../core/race';
import { sessionFor, sessionLabel } from '../core/session';
import { applyChange, dayContext, effectiveDay, plannedDay, setRace, setSession } from '../core/store';
import { suppsFor, unitText } from '../core/supps';
import type { AppState, Day } from '../core/types';
import { favName } from '../core/variants';
import { fr, kcal } from './format';
import { ImprevuSheet } from './ImprevuSheet';
import { ItemSheet, type Scope } from './ItemSheet';
import { MealCard } from './MealCard';
import { RaceSheet } from './RaceSheet';
import { SessionSheet } from './SessionSheet';
import { Seg, Sheet } from './Sheet';
import { VariantsSheet } from './VariantsSheet';

interface Props {
  state: AppState;
  now: Date;
  /** Jour choisi depuis un autre onglet (Semaine), sinon null. */
  focusDay: number | null;
  onUpdate: (next: AppState, message?: string) => void;
  onSettings: () => void;
}

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

type Open =
  | { k: 'item'; mi: number; ii: number | null }
  | { k: 'act'; mi: number }
  | { k: 'imp'; mi: number }
  | { k: 'var'; mi: number }
  | { k: 'fav'; mi: number }
  | { k: 'sess' }
  | { k: 'race' }
  | null;

export function Today({ state, now, focusDay, onUpdate, onSettings }: Props) {
  const todayIdx = weekdayIndex(now);
  const [sel, setSel] = useState(focusDay ?? todayIdx);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [sheet, setSheet] = useState<Open>(null);
  const [suppOpen, setSuppOpen] = useState(true);
  const [favScope, setFavScope] = useState<Scope>('today');

  useEffect(() => { setSel(todayIdx); setOpen({}); setSheet(null); }, [todayIdx, now.toDateString()]);
  useEffect(() => { if (focusDay !== null) { setSel(focusDay); setOpen({}); } }, [focusDay]);

  const isToday = sel === todayIdx;
  // Les jours passés de la semaine affichent la semaine prochaine : on regarde toujours devant soi.
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((sel - todayIdx + 7) % 7), 12);
  const planned = plannedDay(state, date);
  // Chaque jour affiché est une vraie date : ses changements « ce jour seulement » ne valent que pour elle.
  const day = effectiveDay(state, date);
  const sess = sessionFor(state, date);
  const ck = checkDay(day, state.goals, dayContext(state, date));
  const fix = suggestFix(day, state.goals.limit);
  const t = ck.totals;
  const nowMeal = isToday ? currentMealIndex(day, now) : -1;
  const isOpen = (i: number) => open[i] ?? i === (isToday ? nowMeal : 0);
  const color = ck.over ? 'var(--warn)' : 'var(--ok2)';
  const pct = Math.min(100, (t.k / state.goals.limit) * 100);
  const role = raceRole(date, state.race);
  const raceLines = role ? raceDay(state.plan[sel], role, state.goals.limit).lines : [];
  const supps = suppsFor(state, date, (d) => effectiveDay(state, d));
  const allLabel = `Tous les ${NAMES[sel].toLowerCase()}s`;
  const dayLabel = isToday ? "Aujourd'hui seulement" : `Le ${date.getDate()}/${date.getMonth() + 1} seulement`;
  // Autour d'une course, la journée est adaptée : un changement ne vaut que pour cette date, jamais pour le plan.
  const scopes: [Scope, string][] = role ? [['today', dayLabel]] : isToday ? [['today', dayLabel], ['always', allLabel]] : [['always', allLabel]];
  const defScope: Scope = scopes[0][0];

  const edit = (change: Change, scope: Scope, msg?: string) => {
    const r = applyChange(state, date, change, scope);
    const fallback = scope === 'today' ? "Modifié pour aujourd'hui" : r.planChanged ? 'Plan modifié' : "Modifié pour aujourd'hui seulement : cet aliment n'est pas dans ton plan de la semaine";
    onUpdate(r.state, r.note ?? (scope === 'always' && !r.planChanged ? fallback : msg ?? fallback));
  };
  const setToday = (d: Day, msg: string) => onUpdate({ ...state, overrides: { ...state.overrides, [isoDate(date)]: d } }, msg);
  const macro = (val: number, label: string, ok: boolean, sub: string) => (
    <div><b class={ok ? '' : 'warn'}>{fr(Math.round(val))} g</b><span>{label}</span><i class={ok ? '' : 'warn'}>{sub}</i></div>
  );
  const favOf = (mi: number) => state.favs.some((f) => JSON.stringify(f.items) === JSON.stringify(day.meals[mi].items));

  return (
    <div class="page">
      <header class="top">
        <div>
          <div class="kicker">{isToday ? "Aujourd'hui" : 'Plan du'}</div>
          <h1>{NAMES[sel]}</h1>
          <button class="sess-btn" aria-label="Modifier la séance du jour" onClick={() => setSheet(role === 'J' ? { k: 'race' } : { k: 'sess' })}>
            {sessionLabel(sess, day)} <span style={{ color: 'var(--l4)' }}>✎</span>
          </button>
          {day.moved && <div class="muted">Menu du {day.moved}</div>}
        </div>
        <button class="icon-btn" aria-label="Réglages" onClick={onSettings}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" /></svg>
        </button>
      </header>

      <nav class="chips" aria-label="Jours">
        {LETTERS.map((l, i) => (
          <button key={i} aria-label={NAMES[i]} aria-pressed={i === sel} class={`chip ${i === sel ? 'on' : ''} ${i === todayIdx ? 'today' : ''}`} onClick={() => { setSel(i); setOpen({}); }}>{l}</button>
        ))}
      </nav>

      {role && (
        <section class="race" aria-label="Course HYROX">
          <b>{role === 'J' ? `Jour de course · départ ${Math.floor(state.race!.time / 60)} h${state.race!.time % 60 ? String(state.race!.time % 60).padStart(2, '0') : ''}` : role === 'J+1' ? 'Lendemain de course' : role === 'J-1' ? 'Course HYROX demain' : 'Course HYROX dans 2 jours'}</b>
          <div>{RACE_TEXT[role]}</div>
          {raceLines.length > 0 && <div class="muted" style={{ color: 'var(--info)' }}>Adapté pour la course : {raceLines.join(' · ')}</div>}
        </section>
      )}

      {(supps.take.length > 0 || supps.skips.length > 0) && (
        <section class="supp" aria-label="Compléments">
          <button class="meal-h" aria-expanded={suppOpen} onClick={() => setSuppOpen(!suppOpen)}>
            <span class="n">Compléments</span>
            <span class="k">{supps.take.length ? `${supps.take.length} à prendre` : 'rien aujourd’hui'} {suppOpen ? '⌃' : '⌄'}</span>
          </button>
          {suppOpen && (
            <>
              {supps.take.map((x) => <div key={x.supp.id} class="line"><div>{x.supp.n}<small>{x.when}</small></div><b>{unitText(x.dose, x.supp.unit)}</b></div>)}
              {supps.skips.map((x) => <div key={x} class="note">{x}</div>)}
            </>
          )}
        </section>
      )}

      <section class="card" aria-label="Total du jour">
        <div class="row">
          <div class="total" style={{ color }} data-testid="total">{kcal(t.k)} <small>kcal</small></div>
          <div class="muted">{t.cheat > 0 ? '+ cheat meal' : `limite ${kcal(state.goals.limit)}`}</div>
        </div>
        <div class="bar"><div style={{ width: `${pct}%`, background: color }} /></div>
        <div class="macros">
          {macro(t.p, 'Protéines', ck.pOk, ck.skip ? 'non contrôlé' : `≥ ${state.goals.p} g`)}
          {macro(t.l, 'Lipides', ck.lOk, ck.skip ? 'non contrôlé' : `${state.goals.lmin}–${state.goals.lmax} g`)}
          {macro(t.c, 'Glucides', ck.gOk, ck.skip ? 'non contrôlé' : `≈ ${ck.gTarget} g`)}
        </div>
        {t.cheat > 0 && <div class="muted" style={{ textAlign: 'center', marginTop: 10 }}>+ cheat meal {kcal(t.cheat)} kcal (hors garde-fou)</div>}
        {ck.why && t.cheat === 0 && <div class="muted" style={{ textAlign: 'center', marginTop: 10 }}>Macros non contrôlées : {ck.why}</div>}
        {t.unknown.length > 0 && <div class="muted warn" style={{ marginTop: 10 }}>Valeurs inconnues : {t.unknown.join(', ')}</div>}
      </section>

      {ck.over && (
        <div class="banner" role="alert">
          <div>Au-dessus de {kcal(state.goals.limit)} kcal.{fix ? ` Suggestion : ${fix.text}.` : ' Réduis un féculent.'}</div>
          {fix && <button onClick={() => edit(setGrams(fix.mealIndex, fix.name, fix.newGrams, fix.itemIndex), defScope, `${fix.name} : ${fix.newGrams} g`)}>Appliquer</button>}
        </div>
      )}

      {day.meals.map((m, i) => (
        <MealCard key={i} meal={m} open={isOpen(i)} now={i === nowMeal}
          onToggle={() => setOpen({ ...open, [i]: !isOpen(i) })}
          onItem={(ii) => setSheet({ k: 'item', mi: i, ii })}
          onAdd={() => setSheet({ k: 'item', mi: i, ii: null })}
          onMore={() => setSheet({ k: 'act', mi: i })}
          onImprevu={() => setSheet({ k: 'imp', mi: i })}
          onCancelImprevu={() => setToday(cancelImprevu(day, i), 'Imprévu annulé')} />
      ))}

      {sheet?.k === 'item' && (
        <ItemSheet day={day} mealIndex={sheet.mi} itemIndex={sheet.ii} isToday={isToday} scopes={scopes} excl={state.excl}
          onClose={() => setSheet(null)}
          onApply={(c, scope, msg) => { setSheet(null); edit(c, scope, msg); }} />
      )}

      {sheet?.k === 'act' && (
        <Sheet title={shortMealName(day.meals[sheet.mi].name)} onClose={() => setSheet(null)}>
          <div class="list">
            <button class="opt" onClick={() => setSheet({ k: 'var', mi: sheet.mi })}>Varier ce repas</button>
            {isToday && <button class="opt" onClick={() => setSheet({ k: 'imp', mi: sheet.mi })}>Repas imprévu</button>}
            {favOf(sheet.mi)
              ? <div class="opt" style={{ color: 'var(--l2)' }}>★ Déjà dans tes favoris</div>
              : <button class="opt" onClick={() => { const items = day.meals[sheet.mi].items; onUpdate({ ...state, favs: [...state.favs, { name: favName(items), items: structuredClone(items) }] }, 'Ajouté aux favoris'); setSheet(null); }}>☆ Enregistrer en favori</button>}
            <button class="opt" onClick={() => { setFavScope(defScope); setSheet({ k: 'fav', mi: sheet.mi }); }}>Remplacer par un favori</button>
          </div>
        </Sheet>
      )}

      {sheet?.k === 'fav' && (
        <Sheet title="Remplacer par un favori" kicker={shortMealName(day.meals[sheet.mi].name)} onClose={() => setSheet(null)}>
          {state.favs.length === 0 && <div class="muted">Pas encore de favori : ⋯ › Enregistrer en favori sur un repas que tu aimes.</div>}
          <div class="list">
            {state.favs.map((f, k) => (
              <button key={k} class="opt" onClick={() => { setSheet(null); edit(replaceMeal(sheet.mi, f.items), favScope, `${f.name} au menu`); }}>
                {f.name} <span>{kcal(mealTotals({ name: '', items: f.items }).k)} kcal</span>
              </button>
            ))}
          </div>
          <Seg label="Portée" value={favScope} options={scopes} onChange={setFavScope} />
        </Sheet>
      )}

      {sheet?.k === 'var' && (
        <VariantsSheet meal={day.meals[sheet.mi]} scopes={scopes} excl={state.excl}
          onClose={() => setSheet(null)}
          onApply={(items, scope) => { const mi = sheet.mi; setSheet(null); edit(replaceMeal(mi, items), scope, 'Repas varié'); }} />
      )}

      {sheet?.k === 'imp' && (
        <ImprevuSheet current={day} planned={planned} mealIndex={sheet.mi} limit={state.goals.limit}
          onClose={() => setSheet(null)}
          onApply={(d) => { const mi = sheet.mi; setSheet(null); setOpen({ ...open, [mi]: true }); setToday(d, 'Imprévu enregistré pour aujourd’hui'); }} />
      )}

      {sheet?.k === 'sess' && (
        <SessionSheet state={state} dayIndex={sel} isToday={isToday} current={sess}
          onClose={() => setSheet(null)}
          onSave={(s2, scope) => { setSheet(null); onUpdate(setSession(state, date, s2, scope), 'Séance modifiée'); }}
          onMoveMenu={(i) => { setSheet(null); setOpen({}); setToday({ ...structuredClone(state.plan[i]), name: day.name, moved: NAMES[i].toLowerCase() }, `Menu du ${NAMES[i].toLowerCase()} pour aujourd'hui`); }}
          onRace={() => setSheet({ k: 'race' })} />
      )}

      {sheet?.k === 'race' && (
        <RaceSheet race={state.race} now={now} onClose={() => setSheet(null)}
          onSave={(r) => { setSheet(null); onUpdate(setRace(state, r), r ? 'Course enregistrée' : 'Course supprimée'); }} />
      )}
    </div>
  );
}
