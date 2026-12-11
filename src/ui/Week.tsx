import { useState } from 'preact/hooks';
import { analyse, applyAdvice, type Advice, type Perf } from '../core/bilan';
import { addDays, isoDate, weekdayIndex } from '../core/dates';
import { checkDay } from '../core/goals';
import { dayContext, effectiveDay } from '../core/store';
import type { AppState } from '../core/types';
import { fr, kcal } from './format';
import { Seg } from './Sheet';

interface Props {
  state: AppState;
  now: Date;
  onOpenDay: (i: number) => void;
  onUpdate: (next: AppState, message?: string) => void;
}

const NAMES = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const num = (s: string) => { const x = parseFloat(s.replace(',', '.')); return Number.isFinite(x) && x > 0 ? x : null; };

export function Week({ state, now, onOpenDay, onUpdate }: Props) {
  const monday = addDays(now, -weekdayIndex(now));
  const rows = NAMES.map((n, i) => {
    const date = addDays(monday, i);
    const day = effectiveDay(state, date);
    const ck = checkDay(day, state.goals, dayContext(state, date));
    const k = ck.totals.k + ck.totals.cheat;
    const off = !ck.skip && (ck.over || !ck.pOk || !ck.lOk);
    return { n, i, k, p: ck.totals.p, off, cheat: ck.totals.cheat > 0 };
  });
  const avg = rows.reduce((a, r) => a + r.k, 0) / 7;
  const avgP = rows.reduce((a, r) => a + r.p, 0) / 7;
  const offCount = rows.filter((r) => r.off).length;

  const last = state.hist[state.hist.length - 1];
  const [w, setW] = useState('');
  const [t, setT] = useState('');
  const [perf, setPerf] = useState<Perf>('stable');
  const [advice, setAdvice] = useState<Advice | null>(null);
  const wn = num(w);

  const run = () => {
    if (wn === null) return;
    const a = analyse(wn, num(t), perf, last, state.sessions, state.plan);
    setAdvice(a);
    onUpdate({ ...state, hist: [...state.hist, { date: isoDate(now), w: wn, t: num(t) }] }, 'Bilan enregistré');
  };

  return (
    <div class="page">
      <header><div class="kicker">Cette semaine</div><h1>Semaine</h1></header>
      <section class="card" aria-label="Moyennes">
        <div class="grid2" style={{ textAlign: 'center' }}>
          <div><div class="total" data-testid="avg">{kcal(avg)}</div><div class="muted">kcal par jour en moyenne (cheat compris)</div></div>
          <div><div class="total">{fr(Math.round(avgP))} g</div><div class="muted">protéines par jour</div></div>
        </div>
        <div class="muted" style={{ textAlign: 'center', marginTop: 10 }}>{offCount === 0 ? 'Tous les jours sont dans tes objectifs.' : `${offCount} jour${offCount > 1 ? 's' : ''} hors objectifs`}</div>
      </section>
      <div class="list">
        {rows.map((r) => (
          <button key={r.i} class="week-row" onClick={() => onOpenDay(r.i)}>
            <span>{r.n}{r.cheat && <span class="tag">cheat</span>}</span>
            <span class={r.off ? 'warn' : ''}>{kcal(r.k)} kcal</span>
            <span class="muted">{fr(Math.round(r.p))} g P ›</span>
          </button>
        ))}
      </div>

      <div class="kicker">Bilan toutes les 2 semaines</div>
      <section class="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-label="Bilan">
        {last && <div class="muted">Dernier relevé le {last.date.split('-').reverse().join('/')} : {fr(last.w)} kg{last.t ? ` · ${fr(last.t)} cm` : ''}</div>}
        <div class="grid2">
          <label class="field"><input inputMode="decimal" placeholder="Poids (kg)" aria-label="Poids en kg" value={w} onInput={(e) => setW(e.currentTarget.value)} /></label>
          <label class="field"><input inputMode="decimal" placeholder="Taille (cm)" aria-label="Tour de taille en cm" value={t} onInput={(e) => setT(e.currentTarget.value)} /></label>
        </div>
        <div class="muted">Performances à l'entraînement</div>
        <Seg label="Performances" value={perf} options={[['hausse', 'En hausse'], ['stable', 'Stables'], ['baisse', 'En baisse']]} onChange={setPerf} />
        <button class="btn" disabled={wn === null} style={{ height: 44, opacity: wn === null ? 0.4 : 1 }} onClick={run}>Analyser</button>
        {advice && (
          <div class="info" role="status">
            <div>{advice.text}</div>
            {advice.sign !== 0 && advice.days.length > 0 && (
              <button class="btn" style={{ marginTop: 8 }} onClick={() => { onUpdate({ ...state, plan: applyAdvice(state.plan, advice) }, 'Plan ajusté'); setAdvice(null); }}>Appliquer au plan</button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
