import { useState } from 'preact/hooks';
import { dayTotals } from '../core/nutrition';
import { SESSION_TYPES, isTrainingSession, sessionLabel } from '../core/session';
import type { AppState, Session } from '../core/types';
import { kcal } from './format';
import { Seg, Sheet, Stepper } from './Sheet';

const NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

interface Props {
  state: AppState;
  dayIndex: number;
  isToday: boolean;
  current: Session;
  onSave: (sess: Session, scope: 'today' | 'always') => void;
  onMoveMenu: (fromIndex: number) => void;
  onRace: () => void;
  onClose: () => void;
}

export function SessionSheet({ state, dayIndex, isToday, current, onSave, onMoveMenu, onRace, onClose }: Props) {
  const [s, setS] = useState<Session>({ ...current, type: current.type === 'Course HYROX' ? 'Course' : current.type });
  const [scope, setScope] = useState<'today' | 'always'>(isToday ? 'today' : 'always');
  const [move, setMove] = useState(false);
  const train = isTrainingSession(s);
  return (
    <Sheet title={`Séance · ${NAMES[dayIndex]}`} onClose={onClose} ok={{ onClick: () => onSave(s, scope) }}>
      <Seg label="Séance" value={s.on ? 'on' : 'off'} options={[['off', 'Repos'], ['on', 'Séance']]} onChange={(v) => setS({ ...s, on: v === 'on' })} />
      {s.on && (
        <>
          <div class="pills" role="group" aria-label="Type de séance">
            {SESSION_TYPES.map((t) => <button key={t} class={`pill ${s.type === t ? 'on' : ''}`} aria-pressed={s.type === t} onClick={() => setS({ ...s, type: t })}>{t}</button>)}
          </div>
          <div class="row" style={{ alignItems: 'center' }}>
            <span>Heure</span>
            <Stepper label="Heure" value={hm(s.time)} onMinus={() => setS({ ...s, time: Math.max(300, s.time - 15) })} onPlus={() => setS({ ...s, time: Math.min(1380, s.time + 15) })} />
          </div>
          <div class="info">Collation pré-séance vers {hm(Math.max(0, s.time - 120))} · après séance vers {hm(s.time + 75)}. Glucides visés : {train ? `séance (≈ ${state.goals.gtrain} g)` : `repos (≈ ${state.goals.grest} g)`}.</div>
        </>
      )}
      <Seg label="Portée" value={scope} options={isToday ? [['today', "Aujourd'hui seulement"], ['always', `Tous les ${NAMES[dayIndex]}s`]] : [['always', `Tous les ${NAMES[dayIndex]}s`]]} onChange={setScope} />
      <button class="btn light" onClick={onRace}>🏁 C'est une course HYROX</button>
      {isToday && (
        <>
          <button class="btn light" aria-expanded={move} onClick={() => setMove(!move)}>Prendre le menu d'un autre jour</button>
          {move && (
            <div class="list">
              {state.plan.map((d, i) => i === dayIndex ? null : (
                <button key={i} class="opt" onClick={() => onMoveMenu(i)}>
                  {d.name} <span>{sessionLabel(state.sessions[i], d)} · {kcal(dayTotals(d).k)} kcal</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}
