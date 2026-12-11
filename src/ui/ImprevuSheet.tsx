import { useMemo, useState } from 'preact/hooks';
import { DISHES, DISH_CATS, applyImprevu } from '../core/imprevu';
import { shortMealName } from '../core/goals';
import { dayTotals } from '../core/nutrition';
import type { Day } from '../core/types';
import { kcal } from './format';
import { Seg, Sheet } from './Sheet';

interface Props {
  current: Day;
  planned: Day;
  mealIndex: number;
  limit: number;
  onApply: (day: Day) => void;
  onClose: () => void;
}

export function ImprevuSheet({ current, planned, mealIndex, limit, onApply, onClose }: Props) {
  const startItems = current.meals[mealIndex].impItems ?? [];
  const [items, setItems] = useState<{ n: string; k: number }[]>(startItems);
  const [mode, setMode] = useState<'list' | 'own'>('list');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Tout');
  const [nn, setNn] = useState('');
  const [nk, setNk] = useState('');
  const [rebal, setRebal] = useState(true);
  const tot = items.reduce((a, x) => a + (x.k || 0), 0);
  const res = useMemo(() => applyImprevu(current, planned, mealIndex, items, rebal, limit), [items, rebal]);
  const planK = dayTotals(planned).k;
  const nk2 = parseInt(nk.replace(/\D/g, ''), 10) || 0;
  const dishes = DISHES.filter(([c, n]) => (cat === 'Tout' || c === cat) && (!q.trim() || n.toLowerCase().includes(q.trim().toLowerCase())));
  const newK = dayTotals(res.day).k;
  return (
    <Sheet title={`Imprévu · ${shortMealName(current.meals[mealIndex].name).toLowerCase()}`} onClose={onClose} ok={{ disabled: tot <= 0, onClick: () => onApply(res.day) }}>
      <div class="card">
        <div class="row"><b>Ce que tu as mangé</b><b>{kcal(tot)} kcal</b></div>
        {items.length === 0 && <div class="muted" style={{ marginTop: 8 }}>Choisis un ou plusieurs éléments ci-dessous (plat, boisson, dessert…).</div>}
        {items.map((x, i) => (
          <div key={i} class="row" style={{ marginTop: 8, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>{x.n}</span>
            <input class="home-in" aria-label={`kcal de ${x.n}`} inputMode="numeric" value={String(x.k)} onInput={(e) => { const k = parseInt((e.target as HTMLInputElement).value.replace(/\D/g, ''), 10) || 0; setItems(items.map((y, j) => j === i ? { ...y, k } : y)); }} />
            <span class="muted">kcal</span>
            <button class="btn danger" aria-label={`Retirer ${x.n}`} onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
      </div>
      <Seg label="Ajouter" value={mode} options={[['list', 'Dans la liste'], ['own', 'Je le saisis']]} onChange={setMode} />
      {mode === 'list' ? (
        <>
          <label class="field"><input aria-label="Rechercher un plat" placeholder="Rechercher (frites, pizza, bière…)" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /></label>
          <div class="hscroll scroll">{DISH_CATS.map((c) => <button key={c} class={`pill ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
          <div class="list">
            {dishes.map(([, n, k]) => <button key={n} class="opt" onClick={() => setItems([...items, { n, k }])}>{n} <span>{kcal(k)} kcal +</span></button>)}
          </div>
        </>
      ) : (
        <div class="row" style={{ gap: 8 }}>
          <label class="field" style={{ flex: 1 }}><input aria-label="Nom" placeholder="Nom (facultatif)" value={nn} onInput={(e) => setNn((e.target as HTMLInputElement).value)} /></label>
          <label class="field" style={{ width: 110, flexShrink: 0 }}><input aria-label="kcal" inputMode="numeric" placeholder="kcal" value={nk} onInput={(e) => setNk((e.target as HTMLInputElement).value)} /></label>
          <button class="btn" style={{ height: 48, flexShrink: 0, opacity: nk2 > 0 ? 1 : 0.4 }} onClick={() => { if (nk2 > 0) { setItems([...items, { n: nn.trim() || 'Imprévu', k: nk2 }]); setNn(''); setNk(''); } }}>Ajouter</button>
        </div>
      )}
      <Seg label="Rééquilibrer" value={rebal ? 'on' : 'off'} options={[['on', 'Rééquilibrer ma journée'], ['off', 'Ne rien changer']]} onChange={(v) => setRebal(v === 'on')} />
      {res.lines.length > 0 && <div class="info">{res.lines.map((l) => <div key={l}>{l}</div>)}</div>}
      {tot > 0 && (
        <div class={newK > limit ? 'err' : 'muted'}>
          Journée : {kcal(planK)} prévu → {kcal(newK)} kcal{res.left > 5 ? ` · +${kcal(res.left)} kcal${rebal ? ' impossibles à compenser aujourd’hui' : ''}` : ' · objectif tenu'}
        </div>
      )}
      <div class="muted">Les protéines ne bougent jamais. Les macros de la journée ne sont pas contrôlées (inconnues).</div>
    </Sheet>
  );
}
