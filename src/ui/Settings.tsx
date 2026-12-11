import { useState } from 'preact/hooks';
import { isoDate } from '../core/dates';
import { exportJson, importJson, resetToV7 } from '../core/store';
import type { AppState } from '../core/types';

interface Props {
  state: AppState;
  now: Date;
  storageOk: boolean;
  onReplace: (s: AppState, message: string) => void;
}

async function exportFile(state: AppState, now: Date) {
  const name = `mon-plan-${isoDate(now)}.json`;
  const blob = new Blob([exportJson(state)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Mon plan' }); return; } catch { /* annulé : rien */ return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Settings({ state, now, storageOk, onReplace }: Props) {
  const [error, setError] = useState<string | null>(null);

  const restore = async (input: HTMLInputElement) => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    const r = importJson(await f.text());
    if (!r.ok) { setError(r.error); return; }
    setError(null);
    if (confirm('Remplacer ton plan actuel par cette sauvegarde ?')) onReplace(r.state, 'Sauvegarde restaurée');
  };

  return (
    <div class="page">
      <header><h1>Réglages</h1></header>
      {!storageOk && <div class="banner">Sauvegarde impossible sur cet appareil — exporte ton plan.</div>}

      <div class="kicker">Sauvegarde</div>
      <div class="list">
        <button class="opt" onClick={() => exportFile(state, now)}>Exporter mon plan <span>fichier .json</span></button>
        <label class="opt" style={{ cursor: 'pointer' }}>
          Restaurer une sauvegarde
          <input type="file" accept=".json,application/json" aria-label="Restaurer une sauvegarde" style={{ position: 'absolute', left: '-9999px' }} onChange={(e) => restore(e.currentTarget)} />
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
    </div>
  );
}
