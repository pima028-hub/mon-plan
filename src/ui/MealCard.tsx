import { mealTotals } from '../core/nutrition';
import type { Meal } from '../core/types';
import { fr, kcal, stateText } from './format';
import { itemTotals } from '../core/nutrition';

interface Props {
  meal: Meal;
  open: boolean;
  now: boolean;
  onToggle: () => void;
  onItem: (index: number) => void;
  onAdd: () => void;
}

export function MealCard({ meal, open, now, onToggle, onItem, onAdd }: Props) {
  const t = mealTotals(meal);
  const cheat = (meal.cheat ?? 0) > 0;
  return (
    <section class={`meal ${now ? 'now' : ''}`} aria-label={meal.name}>
      <button class="meal-h" aria-expanded={open} onClick={onToggle}>
        <span class="n">{meal.name}</span>
        <span class={`k ${cheat ? 'cheat' : ''}`}>{kcal(t.k + t.cheat)} kcal {cheat ? '' : open ? '⌃' : '⌄'}</span>
      </button>
      {cheat && open && <div class="note">Budget libre, hors garde-fou.</div>}
      {open && !cheat && (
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
          <button class="add" onClick={onAdd}>+ Ajouter un aliment</button>
        </>
      )}
    </section>
  );
}
