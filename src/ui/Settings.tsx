import { useState } from 'preact/hooks';
import { isoDate } from '../core/dates';
import { exportJson, importJson, resetToV7, setRace } from '../core/store';
import { FREQ_LABEL, UNIT_STEP, unitText } from '../core/supps';
import type { AppState, Goals, Supp, SuppFreq, Theme } from '../core/types';
import { RaceSheet } from './RaceSheet';
import { Seg, Sheet, Stepper } from './Sheet';
import { kcal } from './format';

interface Props {
  state: AppState;
  now: Date;
  storageOk: boolean;
  onReplace: (s: AppState, message?: string) => void;
  onBack: () => void;
}

async function exportFile(state: AppState, now: Date): Promise<boolean> {
  const name = `mon-plan-${isoDate(now)}.json`;
  const blob = new Blob([exportJson(state)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Mon plan' }); return true; } catch { return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}

const GOALS: [keyof Goals, string, number, string][] = [
  ['limit', 'Limite par jour', 50, 'kcal'], ['p', 'Protéines minimum', 5, 'g'], ['lmin', 'Lipides minimum', 5, 'g'],
  ['lmax', 'Lipides maximum', 5, 'g'], ['grest', 'Glucides jour de repos', 10, 'g'], ['gtrain', 'Glucides jour de séance', 10, 'g'],
];
const FREQS = Object.keys(FREQ_LABEL) as SuppFreq[];
const daysSince = (iso: string, now: Date) => Math.round((new Date(`${iso}T12:00`).getTime() - new Date(`${isoDate(now)}T12:00`).getTime()) / -86400000);

export function Settings({ state, now, storageOk, onReplace, onBack }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [newEx, setNewEx] = useState('');
  const [raceOpen, setRaceOpen] = useState(false);
  const [supp, setSupp] = useState<Supp | null>(null);

  const restore = async (input: HTMLInputElement) => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    const r = importJson(await f.text());
    if (!r.ok) { setError(r.error); return; }
    setError(null);
    if (confirm('Remplacer ton plan actuel par cette sauvegarde ?')) onReplace(r.state, 'Sauvegarde restaurée');
  };
  const setGoal = (k: keyof Goals, d: number) => {
    const g = { ...state.goals, [k]: Math.max(0, state.goals[k] + d) };
    if (g.lmin > g.lmax) return;
    onReplace({ ...state, goals: g });
  };
  const putSupp = (s: Supp) => onReplace({ ...state, supps: state.supps.some((x) => x.id === s.id) ? state.supps.map((x) => (x.id === s.id ? s : x)) : [...state.supps, s] });
  const age = state.lastExport ? daysSince(state.lastExport, now) : null;

  return (
    <div class="page">
      <header class="top">
        <div><div class="kicker">Mon plan</div><h1>Réglages</h1></div>
        <button class="btn light" onClick={onBack}>OK</button>
      </header>
      {!storageOk && <div class="banner">Sauvegarde impossible sur cet appareil — exporte ton plan.</div>}

      <div class="kicker">Objectifs</div>
      <div class="list">
        {GOALS.map(([k, label, step, unit]) => (
          <div key={k} class="set-row">
            <div class="t">{label}</div>
            <Stepper label={label} value={`${k === 'limit' ? kcal(state.goals[k]) : state.goals[k]} ${unit}`} onMinus={() => setGoal(k, -step)} onPlus={() => setGoal(k, step)} />
          </div>
        ))}
      </div>

      <div class="kicker">Apparence</div>
      <Seg<Theme> label="Thème" value={state.theme} options={[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']]} onChange={(t) => onReplace({ ...state, theme: t })} />

      <div class="kicker">Compétition</div>
      <div class="list">
        <button class="opt" onClick={() => setRaceOpen(true)}>Course HYROX <span>{state.race ? `${state.race.date.split('-').reverse().join('/')} ›` : 'aucune ›'}</span></button>
      </div>

      <div class="kicker">Mes compléments</div>
      <div class="list">
        {state.supps.map((s) => (
          <div key={s.id} class="set-row">
            <button style={{ textAlign: 'left', flex: 1 }} onClick={() => setSupp(s)}>
              <div class="t" style={{ color: s.on ? 'var(--l1)' : 'var(--l4)' }}>{s.n}</div>
              <div class="s">{s.freq === 'mg' ? 'dose selon ton menu' : unitText(s.dose, s.unit)} · {FREQ_LABEL[s.freq]}</div>
            </button>
            <input type="checkbox" role="switch" aria-label={`${s.n} activé`} checked={s.on} onChange={() => putSupp({ ...s, on: !s.on })} style={{ width: 24, height: 24, accentColor: 'var(--acc)' }} />
          </div>
        ))}
        <button class="opt" style={{ color: 'var(--acc)' }} onClick={() => setSupp({ id: `c${Date.now()}`, n: '', dose: 1, unit: 'gélule', freq: 'all', when: 'avec un repas', on: true, why: '' })}>+ Ajouter un complément</button>
      </div>

      <div class="kicker">Aliments exclus</div>
      <div class="list">
        {state.excl.map((x) => (
          <div key={x} class="set-row"><div class="t">{x}</div><button class="btn danger" aria-label={`Ne plus exclure ${x}`} onClick={() => onReplace({ ...state, excl: state.excl.filter((y) => y !== x) })}>Retirer</button></div>
        ))}
        <div class="set-row">
          <input class="home-in" style={{ flex: 1, textAlign: 'left' }} aria-label="Aliment à exclure" placeholder="Ajouter un aliment" value={newEx} onInput={(e) => setNewEx(e.currentTarget.value)} />
          <button class="btn" disabled={!newEx.trim()} onClick={() => { const v = newEx.trim(); if (v && !state.excl.includes(v)) onReplace({ ...state, excl: [...state.excl, v] }, `${v} ne sera plus proposé`); setNewEx(''); }}>Ajouter</button>
        </div>
      </div>
      <div class="muted">Jamais proposés dans les échanges, variantes et suggestions.</div>

      <div class="kicker">Sauvegarde</div>
      {(age === null || age >= 14) && <div class="info">{age === null ? 'Tu n’as encore jamais exporté ton plan.' : `Dernière sauvegarde il y a ${age} jours.`} Exporte-le pour ne rien perdre.</div>}
      <div class="list">
        <button class="opt" onClick={async () => { if (await exportFile(state, now)) onReplace({ ...state, lastExport: isoDate(now) }, 'Plan exporté'); }}>Exporter mon plan <span>{state.lastExport ? `dernier : ${state.lastExport.split('-').reverse().join('/')}` : 'fichier .json'}</span></button>
        <label class="opt" style={{ cursor: 'pointer' }}>
          Restaurer une sauvegarde
          <input type="file" aria-label="Restaurer une sauvegarde" style={{ position: 'absolute', left: '-9999px' }} onChange={(e) => restore(e.currentTarget)} />
          <span>›</span>
        </label>
      </div>
      {error && <div class="banner" role="alert">{error}</div>}
      <div class="muted">Tes données restent sur cet iPhone. Exporte ton plan de temps en temps (Fichiers, iCloud Drive) et ouvre toujours l'app depuis son icône.</div>

      <div class="kicker">Plan</div>
      <div class="list">
        <button class="opt" style={{ color: 'var(--warn)' }} onClick={() => {
          if (confirm('Revenir au plan v7 ? Tes changements seront effacés (objectifs conservés).')) onReplace(resetToV7(state), 'Plan v7 rétabli');
        }}>Revenir au plan v7</button>
      </div>

      {raceOpen && <RaceSheet race={state.race} now={now} onClose={() => setRaceOpen(false)} onSave={(r) => { setRaceOpen(false); onReplace(setRace(state, r), r ? 'Course enregistrée' : 'Course supprimée'); }} />}
      {supp && (
        <Sheet title={supp.n || 'Nouveau complément'} onClose={() => setSupp(null)} ok={{ label: 'Enregistrer', disabled: !supp.n.trim(), onClick: () => { putSupp({ ...supp, n: supp.n.trim() }); setSupp(null); } }}>
          <label class="field"><input aria-label="Nom du complément" placeholder="Nom" value={supp.n} onInput={(e) => setSupp({ ...supp, n: e.currentTarget.value })} /></label>
          {supp.freq !== 'mg' && (
            <div class="row" style={{ alignItems: 'center' }}>
              <span>Dose</span>
              <Stepper label="Dose" value={unitText(supp.dose, supp.unit)} onMinus={() => setSupp({ ...supp, dose: Math.max(UNIT_STEP[supp.unit] ?? 1, supp.dose - (UNIT_STEP[supp.unit] ?? 1)) })} onPlus={() => setSupp({ ...supp, dose: supp.dose + (UNIT_STEP[supp.unit] ?? 1) })} />
            </div>
          )}
          <div class="pills">{Object.keys(UNIT_STEP).map((u) => <button key={u} class={`pill ${supp.unit === u ? 'on' : ''}`} onClick={() => setSupp({ ...supp, unit: u })}>{u}</button>)}</div>
          <div class="muted">Quand</div>
          <div class="pills">{FREQS.map((f) => <button key={f} class={`pill ${supp.freq === f ? 'on' : ''}`} onClick={() => setSupp({ ...supp, freq: f })}>{FREQ_LABEL[f]}</button>)}</div>
          <label class="field"><input aria-label="Moment de la prise" placeholder="Moment (ex. au souper)" value={supp.when} onInput={(e) => setSupp({ ...supp, when: e.currentTarget.value })} /></label>
          {supp.why && <div class="muted">{supp.why}</div>}
          {state.supps.some((x) => x.id === supp.id) && <button class="btn danger" onClick={() => { onReplace({ ...state, supps: state.supps.filter((x) => x.id !== supp.id) }, 'Complément supprimé'); setSupp(null); }}>Supprimer ce complément</button>}
        </Sheet>
      )}
    </div>
  );
}
