import { useState } from 'preact/hooks';
import { shortMealName } from '../core/goals';
import { mealTotals } from '../core/nutrition';
import { variants } from '../core/variants';
import type { Item, Meal } from '../core/types';
import { fr, kcal } from './format';
import { Seg, Sheet } from './Sheet';

interface Props {
  meal: Meal;
  dayName: string;
  isToday: boolean;
  excl: string[];
  onApply: (items: Item[], scope: 'today' | 'always') => void;
  onClose: () => void;
}

export function VariantsSheet({ meal, dayName, isToday, excl, onApply, onClose }: Props) {
  const [seed, setSeed] = useState(0);
  const [sel, setSel] = useState(0);
  const [scope, setScope] = useState<'today' | 'always'>(isToday ? 'today' : 'always');
  const list = variants(meal, seed, excl);
  const cur = mealTotals(meal).k;
  return (
    <Sheet title={`Varier · ${shortMealName(meal.name).toLowerCase()}`} onClose={onClose} ok={{ disabled: !list[sel], onClick: () => onApply(list[sel].items, scope) }}>
      {list.length === 0 && <div class="muted">Pas d'autre idée pour ce repas.</div>}
      {list.map((v, i) => {
        const k = mealTotals({ name: '', items: v.items }).k;
        return (
          <button key={i} class={`var-card ${sel === i ? 'sel' : ''}`} aria-pressed={sel === i} onClick={() => setSel(i)}>
            <div class="row"><b>{v.changes.join(' · ')}</b><span class="muted">{kcal(k)} kcal ({k - cur >= 0 ? '+' : '−'}{kcal(Math.abs(k - cur))})</span></div>
            <div class="muted">{v.items.map(([n, g]) => `${n} ${fr(g)} g`).join(' · ')}</div>
          </button>
        );
      })}
      <button class="btn light" onClick={() => { setSeed(seed + 1); setSel(0); }}>Autres idées</button>
      <Seg label="Portée" value={scope} options={isToday ? [['today', "Aujourd'hui seulement"], ['always', `Tous les ${dayName.toLowerCase()}s`]] : [['always', `Tous les ${dayName.toLowerCase()}s`]]} onChange={setScope} />
    </Sheet>
  );
}
