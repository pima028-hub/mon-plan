import { useState } from 'preact/hooks';
import { addDays, isoDate } from '../core/dates';
import type { Race } from '../core/types';
import { Sheet, Stepper } from './Sheet';

const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function RaceSheet({ race, now, onSave, onClose }: { race: Race | null; now: Date; onSave: (r: Race | null) => void; onClose: () => void }) {
  const days = Array.from({ length: 7 }, (_, k) => addDays(now, k));
  const [date, setDate] = useState(race?.date ?? isoDate(days[0]));
  const [time, setTime] = useState(race?.time ?? 11 * 60);
  return (
    <Sheet title="Course HYROX" onClose={onClose} ok={{ onClick: () => onSave({ date, time }) }}>
      <div class="muted">Les 2 jours avant, le jour même et le lendemain sont adaptés automatiquement, sans jamais dépasser ta limite.</div>
      <div class="days7" role="group" aria-label="Jour de la course">
        {days.map((d, k) => {
          const key = isoDate(d);
          return (
            <button key={key} class={date === key ? 'on' : ''} aria-pressed={date === key} aria-label={d.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setDate(key)}>
              <small>{k === 0 ? 'auj.' : d.toLocaleDateString('fr-BE', { weekday: 'short' }).replace('.', '')}</small>{d.getDate()}
            </button>
          );
        })}
      </div>
      <label class="field"><span class="muted">Ou une autre date</span><input type="date" aria-label="Date de la course" min={isoDate(days[0])} value={date} onInput={(e) => e.currentTarget.value && setDate(e.currentTarget.value)} /></label>
      <div class="row" style={{ alignItems: 'center' }}>
        <span>Départ</span>
        <Stepper label="Départ" value={hm(time)} onMinus={() => setTime(Math.max(360, time - 15))} onPlus={() => setTime(Math.min(1320, time + 15))} />
      </div>
      {race && <button class="btn danger" onClick={() => onSave(null)}>Supprimer la course</button>}
    </Sheet>
  );
}
