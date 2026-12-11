import { useMemo, useState } from 'preact/hooks';
import { addDays } from '../core/dates';
import { OIL, PIECES, shareText, shoppingList } from '../core/courses';
import { effectiveDay } from '../core/store';
import type { AppState } from '../core/types';
import { Stepper } from './Sheet';

interface Props {
  state: AppState;
  now: Date;
  onUpdate: (next: AppState, message?: string) => void;
  onToast: (m: string) => void;
}

const SHORT = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const dm = (d: Date) => `${SHORT[(d.getDay() + 6) % 7]} ${d.getDate()}/${d.getMonth() + 1}`;

export function Courses({ state, now, onUpdate, onToast }: Props) {
  const [start, setStart] = useState(0);
  const [n, setN] = useState(7);
  const [mode, setMode] = useState<'buy' | 'home'>('buy');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const from = addDays(now, start);
  const to = addDays(from, n - 1);
  const range = `${dm(from)} → ${dm(to)}`;
  const { groups, enoughCount } = useMemo(() => shoppingList((d) => effectiveDay(state, d), from, n, state.home), [state, start, n, now.toDateString()]);

  const share = async () => {
    const text = shareText(groups, range, done);
    try {
      if (navigator.share) { await navigator.share({ text, title: 'Courses' }); return; }
    } catch { return; }
    try { await navigator.clipboard.writeText(text); onToast('Liste copiée'); } catch { onToast('Partage impossible sur cet appareil'); }
  };
  const setHome = (name: string, v: string) => {
    const x = parseFloat(v.replace(',', '.'));
    const home = { ...state.home };
    if (Number.isFinite(x) && x > 0) home[name] = x; else delete home[name];
    onUpdate({ ...state, home });
  };
  const unitOf = (name: string) => (PIECES[name] ? PIECES[name][1] : name === OIL ? 'ml' : 'g');

  return (
    <div class="page">
      <header class="top">
        <div><div class="kicker">{range}</div><h1>Courses</h1></div>
        <button class="icon-btn" aria-label="Partager la liste" onClick={share}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
        </button>
      </header>
      <div class="kicker">À partir de</div>
      <div class="days7" role="group" aria-label="Premier jour">
        {Array.from({ length: 7 }, (_, k) => {
          const d = addDays(now, k);
          return <button key={k} class={start === k ? 'on' : ''} aria-pressed={start === k} onClick={() => setStart(k)}>{d.getDate()}<small>{SHORT[(d.getDay() + 6) % 7]}</small></button>;
        })}
      </div>
      <div class="row" style={{ alignItems: 'center' }}>
        <span class="muted">Durée</span>
        <Stepper label="Durée" value={`${n} jours`} onMinus={() => setN(Math.max(1, n - 1))} onPlus={() => setN(Math.min(21, n + 1))} />
      </div>
      <div class="pills">
        {[3, 7, 10, 14].map((x) => <button key={x} class={`pill ${n === x ? 'on' : ''}`} onClick={() => setN(x)}>{x} j</button>)}
      </div>
      <div class="seg" role="radiogroup" aria-label="Mode">
        <button role="radio" aria-checked={mode === 'buy'} class={mode === 'buy' ? 'on' : ''} onClick={() => setMode('buy')}>À acheter</button>
        <button role="radio" aria-checked={mode === 'home'} class={mode === 'home' ? 'on' : ''} onClick={() => setMode('home')}>À la maison</button>
      </div>
      {mode === 'buy' && enoughCount > 0 && <div class="muted">✓ {enoughCount} article{enoughCount > 1 ? 's' : ''} déjà à la maison en quantité suffisante</div>}
      {mode === 'home' && <div class="muted">Note ce que tu as déjà : c'est retiré de la liste.</div>}
      {groups.map((g) => {
        const rows = mode === 'buy' ? g.rows.filter((r) => !r.enough) : g.rows;
        if (!rows.length) return null;
        return (
          <section key={g.name} aria-label={g.name}>
            <div class="kicker" style={{ marginBottom: 6 }}>{g.name}</div>
            <div class="list">
              {rows.map((r) => mode === 'buy' ? (
                <button key={r.name} class={`shop ${done[r.name] ? 'done' : ''}`} aria-pressed={!!done[r.name]} onClick={() => setDone({ ...done, [r.name]: !done[r.name] })}>
                  <span aria-hidden="true" class={`check ${done[r.name] ? 'on' : ''}`}>{done[r.name] ? '✓' : ''}</span>
                  <span class="nm">{r.name}{r.sub && <small class="muted" style={{ display: 'block' }}>{r.sub}</small>}</span>
                  <span class="q">{r.text}</span>
                </button>
              ) : (
                <div key={r.name} class="shop">
                  <span class="nm">{r.name}<small class="muted" style={{ display: 'block' }}>besoin {r.needText}</small></span>
                  <input class="home-in" inputMode="decimal" aria-label={`${r.name} à la maison`} placeholder="0" value={state.home[r.name] ? String(state.home[r.name]).replace('.', ',') : ''} onChange={(e) => setHome(r.name, e.currentTarget.value)} />
                  <span class="muted" style={{ width: 52 }}>{unitOf(r.name)}</span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
