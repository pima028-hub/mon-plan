import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { parseGrams } from '../core/dates';
import { FAMILY_LABEL, FOODS } from '../core/foods';
import { shortMealName } from '../core/goals';
import { dayTotals, itemTotals } from '../core/nutrition';
import { addItem, removeItem, setGrams as changeGrams, swap, type Change } from '../core/changes';
import { candidates, isoGrams } from '../core/swap';
import type { Day } from '../core/types';
import { fr, kcal, stateText } from './format';

export type Scope = 'today' | 'always';

interface Props {
  day: Day;
  mealIndex: number;
  /** null = ajout d'un aliment. */
  itemIndex: number | null;
  /** Faux si on regarde un autre jour que aujourd'hui : seule la portée « toujours » est possible. */
  isToday: boolean;
  excl: string[];
  onApply: (change: Change, scope: Scope, message?: string) => void;
  onClose: () => void;
}


export function ItemSheet({ day, mealIndex, itemIndex, isToday, excl, onApply, onClose }: Props) {
  const excluded = (n: string) => excl.some((x) => n.toLowerCase().includes(x.toLowerCase()));
  const meal = day.meals[mealIndex];
  const cur = itemIndex === null ? null : meal.items[itemIndex];
  const [pick, setPick] = useState<string>(cur ? cur[0] : '');
  const [grams, setGrams] = useState<string>(cur ? fr(cur[1]) : '100');
  const [scope, setScope] = useState<Scope>(isToday ? 'today' : 'always');
  const [query, setQuery] = useState('');

  const options = useMemo(() => {
    if (cur) return candidates(cur[0]).filter((n) => !excluded(n));
    const q = query.trim().toLowerCase();
    return Object.keys(FOODS)
      .filter((n) => !excluded(n) && (!q || n.toLowerCase().includes(q)))
      .sort((a, b) => a.localeCompare(b, 'fr'));
  }, [cur?.[0], query]);

  const choose = (n: string) => {
    setPick(n);
    if (cur) setGrams(fr(n === cur[0] ? cur[1] : isoGrams(cur[0], cur[1], n)));
  };

  const g = parseGrams(grams, cur ? cur[1] : 100);
  const change = useMemo((): Change | null => {
    if (!pick) return null;
    if (!cur) return addItem(mealIndex, pick, g);
    if (pick === cur[0]) return changeGrams(mealIndex, pick, g, itemIndex!);
    return swap(mealIndex, cur[0], pick, g, itemIndex!);
  }, [pick, g]);
  const result = change ? change(day) : null;

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const delta = result ? dayTotals(result.day).k - dayTotals(day).k : 0;
  const remove = () => onApply(removeItem(mealIndex, cur![0], itemIndex!), scope, `${cur![0]} retiré`);
  const scopeAll = `Tous les ${day.name.toLowerCase()}s`;

  return (
    <div class="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} class="sheet scroll" role="dialog" aria-modal="true" aria-label={cur ? cur[0] : 'Ajouter un aliment'}>
        <div class="grab" />
        <div class="row">
          <button class="btn light" onClick={onClose}>Annuler</button>
          <button class="btn" disabled={!result} style={{ opacity: result ? 1 : 0.4 }} onClick={() => change && onApply(change, scope)}>OK</button>
        </div>
        <div>
          <div class="kicker">{shortMealName(meal.name)}</div>
          <h2>{cur ? cur[0] : 'Ajouter un aliment'}</h2>
          {cur && <div class="muted">{FAMILY_LABEL[FOODS[cur[0]]?.family ?? 'autre']} · {fr(cur[1])} g · {kcal(itemTotals(cur[0], cur[1]).k)} kcal</div>}
        </div>

        {pick && (
          <>
            <label class="field">
              <span class="muted" style={{ flexShrink: 0 }}>{pick === cur?.[0] ? 'Grammes' : pick}</span>
              <input aria-label="Grammes" inputMode="decimal" value={grams} onInput={(e) => setGrams((e.target as HTMLInputElement).value)} onFocus={(e) => (e.target as HTMLInputElement).select()} style={{ textAlign: 'right' }} />
              <span class="muted">g</span>
            </label>
            <div class="muted">{stateText(pick, g)} · {kcal(itemTotals(pick, g).k)} kcal{delta ? ` · journée ${delta > 0 ? '+' : '−'}${kcal(Math.abs(delta))} kcal` : ''}</div>
            {result?.note && <div class="info">{result.note}</div>}
          </>
        )}

        <div class="seg" role="radiogroup" aria-label="Portée">
          <button role="radio" aria-checked={scope === 'today'} class={scope === 'today' ? 'on' : ''} disabled={!isToday} style={{ opacity: isToday ? 1 : 0.4 }} onClick={() => setScope('today')}>Aujourd'hui seulement</button>
          <button role="radio" aria-checked={scope === 'always'} class={scope === 'always' ? 'on' : ''} onClick={() => setScope('always')}>{scopeAll}</button>
        </div>

        {!cur && (
          <label class="field">
            <input aria-label="Rechercher un aliment" placeholder="Rechercher un aliment" value={query} onInput={(e) => setQuery((e.target as HTMLInputElement).value)} />
          </label>
        )}
        <div class="kicker">{cur ? 'Remplacer par' : 'Aliments'}</div>
        <div class="list">
          {cur && (
            <button class={`opt ${pick === cur[0] ? 'sel' : ''}`} onClick={() => choose(cur[0])}>
              Garder {cur[0]} <span>{fr(cur[1])} g</span>
            </button>
          )}
          {options.map((n) => (
            <button key={n} class={`opt ${pick === n ? 'sel' : ''}`} onClick={() => choose(n)}>
              {n} <span>{cur ? `${fr(isoGrams(cur[0], cur[1], n))} g` : FAMILY_LABEL[FOODS[n].family]}</span>
            </button>
          ))}
        </div>
        {cur && <button class="btn danger" onClick={remove}>Retirer {cur[0]}</button>}
      </div>
    </div>
  );
}
