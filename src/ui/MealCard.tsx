import { itemTotals, mealTotals } from '../core/nutrition';
import type { Meal } from '../core/types';
import { fr, kcal, stateText } from './format';

interface Props {
  meal: Meal;
  open: boolean;
  now: boolean;
  onToggle: () => void;
  onItem: (index: number) => void;
  onAdd: () => void;
  onMore: () => void;
  onImprevu: () => void;
  onCancelImprevu: () => void;
}

export function MealCard({ meal, open, now, onToggle, onItem, onAdd, onMore, onImprevu, onCancelImprevu }: Props) {
  const t = mealTotals(meal);
  const cheat = (meal.cheat ?? 0) > 0;
  const imp = (meal.imp ?? 0) > 0;
  return (
    <section class={`meal ${now ? 'now' : ''} ${imp ? 'imp-card' : ''}`} aria-label={meal.name}>
      <button class="meal-h" aria-expanded={open} onClick={onToggle}>
        <span class="n">{meal.name}{imp ? ' · imprévu' : ''}</span>
        <span class={`k ${cheat || imp ? 'cheat' : ''}`}>{kcal(t.k + t.cheat)} kcal {cheat ? '' : open ? '⌃' : '⌄'}</span>
      </button>
      {cheat && open && <div class="note">Budget libre, hors garde-fou.</div>}
      {imp && open && (
        <>
          {meal.impItems?.map((x, i) => <div key={i} class="line">{x.n}<span>{kcal(x.k)} kcal</span></div>)}
          <div class="meal-foot">
            <button class="add" onClick={onImprevu}>Modifier l'imprévu</button>
            <button class="add" style={{ color: 'var(--warn)' }} onClick={onCancelImprevu}>Annuler l'imprévu</button>
          </div>
        </>
      )}
      {open && !cheat && !imp && (
        <>
          {meal.items.map(([n, g], i) => (
            <button class="item" key={i} onClick={() => onItem(i)}>
              <div>
                <div class="nm">{n}</div>
                <div class="st">{stateText(n, g)}</div>
              </div>
              <div class="g">{fr(g)} g<span>{kcal(itemTotals(n, g).k)} kcal</span></div>
            </button>
          ))}
          {meal.note && <div class="note">{meal.note}</div>}
          <div class="meal-foot">
            <button class="add" onClick={onAdd}>+ Ajouter un aliment</button>
            <button class="more" aria-label={`Plus d'actions pour ${meal.name}`} onClick={onMore}>⋯</button>
          </div>
        </>
      )}
    </section>
  );
}
