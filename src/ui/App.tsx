import { useEffect, useMemo, useState } from 'preact/hooks';
import { setCustomFoods } from '../core/foods';
import { load, save } from '../core/store';
import type { AppState } from '../core/types';
import { Courses } from './Courses';
import { Foods } from './Foods';
import { Settings } from './Settings';
import { Today } from './Today';
import { Week } from './Week';

const RECOVERED_WARNING = 'Tes données enregistrées étaient illisibles : l’app est repartie du plan v7. Restaure ta dernière sauvegarde dans Réglages.';
const STORAGE_WARNING = 'Sauvegarde impossible sur cet appareil — exporte ton plan';

type Tab = 'plan' | 'week' | 'shop' | 'foods' | 'settings';
const ICON = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const;
const TABS: [Tab, string, preact.JSX.Element][] = [
  ['plan', 'Plan', <svg {...ICON}><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></svg>],
  ['week', 'Semaine', <svg {...ICON}><path d="M5 19V11M12 19V5M19 19v-6" /></svg>],
  ['shop', 'Courses', <svg {...ICON}><path d="M4 5h2l2 11h10l2-8H7" /><circle cx="9" cy="20" r="1" /><circle cx="17" cy="20" r="1" /></svg>],
  ['foods', 'Aliments', <svg {...ICON}><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></svg>],
];

export function App() {
  const [boot] = useState(() => load());
  const [state, setState] = useState<AppState>(boot.state);
  const [storageOk, setStorageOk] = useState(boot.storageOk);
  const [recovered, setRecovered] = useState(boot.recovered);
  const [now, setNow] = useState(() => new Date());
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('plan');
  const [focus, setFocus] = useState<{ day: number } | null>(null);

  // Les aliments personnels doivent être dans la table commune avant tout calcul.
  useMemo(() => setCustomFoods(state.customFoods), [state.customFoods]);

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

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const update = (next: AppState, message?: string) => {
    setCustomFoods(next.customFoods);
    setState(next);
    const ok = save(next);
    if (!ok && storageOk) { setStorageOk(false); setToast(STORAGE_WARNING); }
    else if (message) setToast(message);
  };

  return (
    <div class="app">
      {!storageOk && <div class="banner" style={{ borderRadius: 0 }}>{STORAGE_WARNING}</div>}
      {recovered && <div class="banner" style={{ borderRadius: 0 }}><div>{RECOVERED_WARNING}</div><button onClick={() => setRecovered(false)}>OK</button></div>}
      {tab === 'plan' && <Today state={state} now={now} focusDay={focus?.day ?? null} onUpdate={update} onSettings={() => setTab('settings')} />}
      {tab === 'week' && <Week state={state} now={now} onUpdate={update} onOpenDay={(i) => { setFocus({ day: i }); setTab('plan'); }} />}
      {tab === 'shop' && <Courses state={state} now={now} onUpdate={update} onToast={setToast} />}
      {tab === 'foods' && <Foods state={state} onUpdate={update} />}
      {tab === 'settings' && <Settings state={state} now={now} storageOk={storageOk} onReplace={update} onBack={() => setTab('plan')} />}
      <nav class="tabs" aria-label="Onglets">
        {TABS.map(([id, label, icon]) => (
          <button key={id} class={`tab ${tab === id ? 'on' : ''}`} aria-pressed={tab === id} onClick={() => { if (id === 'plan') setFocus(null); setTab(id); }}>
            {icon}{label}
          </button>
        ))}
      </nav>
      {toast && <div class="toast" role="status">{toast}</div>}
    </div>
  );
}
