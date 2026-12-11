import { useEffect, useState } from 'preact/hooks';
import { applyEdit, load, save } from '../core/store';
import type { AppState } from '../core/types';
import { Today } from './Today';

const STORAGE_WARNING = 'Sauvegarde impossible sur cet appareil — exporte ton plan';

export function App() {
  const [boot] = useState(() => load());
  const [state, setState] = useState<AppState>(boot.state);
  const [storageOk, setStorageOk] = useState(boot.storageOk);
  const [now, setNow] = useState(() => new Date());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onVis = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', onVis);
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(t); };
  }, []);

  useEffect(() => {
    if (state.theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', state.theme);
  }, [state.theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const update = (next: AppState, message?: string) => {
    setState(next);
    const ok = save(next);
    if (!ok && storageOk) { setStorageOk(false); setToast(STORAGE_WARNING); }
    else if (message) setToast(message);
  };

  return (
    <div class="app">
      {!storageOk && <div class="banner" style={{ borderRadius: 0 }}>{STORAGE_WARNING}</div>}
      <Today state={state} now={now} onEdit={(date, day, scope, msg) => update(applyEdit(state, date, day, scope), msg ?? (scope === 'today' ? "Modifié pour aujourd'hui" : 'Plan modifié'))} />
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}
