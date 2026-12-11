import { useEffect, useState } from 'preact/hooks';
import { applyChange, load, save } from '../core/store';
import type { AppState } from '../core/types';
import { Settings } from './Settings';
import { Today } from './Today';

const RECOVERED_WARNING = 'Tes données enregistrées étaient illisibles : l’app est repartie du plan v7. Restaure ta dernière sauvegarde dans Réglages.';
const STORAGE_WARNING = 'Sauvegarde impossible sur cet appareil — exporte ton plan';

export function App() {
  const [boot] = useState(() => load());
  const [state, setState] = useState<AppState>(boot.state);
  const [storageOk, setStorageOk] = useState(boot.storageOk);
  const [recovered, setRecovered] = useState(boot.recovered);
  const [now, setNow] = useState(() => new Date());
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<'today' | 'settings'>('today');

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
      {recovered && <div class="banner" style={{ borderRadius: 0 }}><div>{RECOVERED_WARNING}</div><button onClick={() => setRecovered(false)}>OK</button></div>}
      {tab === 'today' && <Today state={state} now={now} onEdit={(date, change, scope, msg) => { const r = applyChange(state, date, change, scope);
        const fallback = scope === 'today' ? "Modifié pour aujourd'hui" : r.planChanged ? 'Plan modifié' : "Modifié pour aujourd'hui seulement : cet aliment n'est pas dans ton plan de la semaine";
        update(r.state, r.note ?? (scope === 'always' && !r.planChanged ? fallback : msg ?? fallback)); }} />}
      {tab === 'settings' && <Settings state={state} now={now} storageOk={storageOk} onReplace={(s, msg) => update(s, msg)} />}
      <nav class="tabs" aria-label="Onglets">
        <button class={`tab ${tab === 'today' ? 'on' : ''}`} aria-pressed={tab === 'today'} onClick={() => setTab('today')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>
          Aujourd'hui
        </button>
        <button class={`tab ${tab === 'settings' ? 'on' : ''}`} aria-pressed={tab === 'settings'} onClick={() => setTab('settings')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" /></svg>
          Réglages
        </button>
      </nav>
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}
