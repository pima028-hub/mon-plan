import { useEffect, useRef, useState } from 'preact/hooks';
import { FAMILY_LABEL, FOODS, isBuiltin } from '../core/foods';
import { guessFamily, makeFood, offBarcode, offSearch } from '../core/foodsdb';
import { mealTotals } from '../core/nutrition';
import type { AppState, Family, Food } from '../core/types';
import { fr, kcal } from './format';
import { Seg, Sheet } from './Sheet';

interface Props {
  state: AppState;
  onUpdate: (next: AppState, message?: string) => void;
}

type Hit = { name: string; food: Food };
const OFFLINE = 'Pas de connexion : la recherche en ligne ne marche pas. Ajoute l’aliment à la main avec les valeurs de l’étiquette.';
const FAMS = Object.keys(FAMILY_LABEL) as Family[];

export function Foods({ state, onUpdate }: Props) {
  const [q, setQ] = useState('');
  const [src, setSrc] = useState<'mine' | 'off'>('mine');
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ name: string; k: string; p: string; l: string; g: string; state: string; family: Family | null } | null>(null);
  const [scan, setScan] = useState(false);

  const mine = Object.keys(FOODS).filter((n) => !q || n.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.localeCompare(b, 'fr')).slice(0, 60);

  const searchOff = async () => {
    if (!q.trim()) return;
    if (!navigator.onLine) { setErr(OFFLINE); return; }
    setBusy(true); setErr(null);
    try { const r = await offSearch(q.trim()); setHits(r); if (!r.length) setErr('Aucun produit trouvé avec des valeurs nutritionnelles.'); }
    catch { setErr(OFFLINE); }
    finally { setBusy(false); }
  };
  const openEdit = (h?: Hit) => {
    const s = (x: number) => String(x).replace('.', ',');
    setEdit(h ? { name: h.name, k: s(h.food.kcal), p: s(h.food.p), l: s(h.food.l), g: s(h.food.g), state: h.food.state, family: h.food.family } : { name: q, k: '', p: '', l: '', g: '', state: 'cru', family: null });
  };
  const onCode = async (code: string) => {
    setScan(false); setBusy(true); setErr(null);
    try { const h = await offBarcode(code); if (h) openEdit(h); else setErr(`Produit ${code} introuvable : saisis-le à la main.`); }
    catch { setErr(OFFLINE); }
    finally { setBusy(false); }
  };

  const n = (x: string) => parseFloat(x.replace(',', '.'));
  const vals = edit ? [n(edit.k), n(edit.p), n(edit.l), n(edit.g)] : [];
  const valid = !!edit && edit.name.trim().length > 1 && vals.every((x) => Number.isFinite(x) && x >= 0) && vals[1] + vals[2] + vals[3] <= 100;
  const fam = edit ? edit.family ?? (valid ? guessFamily(vals[0], vals[1], vals[2]) : 'autre') : 'autre';
  const save = () => {
    if (!edit || !valid) return;
    const name = edit.name.trim();
    if (isBuiltin(name)) { setErr('Cet aliment existe déjà dans le plan : choisis un autre nom.'); return; }
    const food = makeFood(Math.round(vals[0]), vals[1], vals[2], vals[3], fam, edit.state);
    onUpdate({ ...state, customFoods: { ...state.customFoods, [name]: food } }, `${name} ajouté à ta base`);
    setEdit(null); setSrc('mine'); setQ(name);
  };
  const remove = (name: string) => {
    const c = { ...state.customFoods }; delete c[name];
    onUpdate({ ...state, customFoods: c }, `${name} retiré de ta base`);
  };

  return (
    <div class="page">
      <header class="top">
        <div><div class="kicker">Base d'aliments</div><h1>Aliments</h1></div>
        <button class="icon-btn" aria-label="Scanner un code-barres" onClick={() => { setErr(null); setScan(true); }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M17 9v6" /></svg>
        </button>
      </header>
      <label class="field"><input type="search" placeholder="Chercher un aliment" aria-label="Chercher un aliment" value={q} onInput={(e) => { setQ(e.currentTarget.value); setHits([]); setErr(null); }} onKeyDown={(e) => e.key === 'Enter' && src === 'off' && searchOff()} /></label>
      <Seg label="Où chercher" value={src} options={[['mine', 'Ma base'], ['off', 'Open Food Facts']]} onChange={(v) => { setSrc(v); setErr(null); }} />
      {err && <div class="banner" role="alert">{err}</div>}

      {src === 'mine' && (
        <div class="list">
          {mine.map((name) => {
            const f = FOODS[name];
            return (
              <div key={name} class="opt">
                <div><span>{name}</span><div class="muted">{[FAMILY_LABEL[f.family], f.state, `P ${fr(f.p)} · L ${fr(f.l)} · G ${fr(f.g)}`].filter(Boolean).join(' · ')}</div></div>
                <span>{kcal(f.kcal)} kcal/100 g {!isBuiltin(name) && <button class="btn danger" style={{ height: 28, padding: '0 6px' }} aria-label={`Retirer ${name}`} onClick={() => confirm(`Retirer ${name} de ta base ?`) && remove(name)}>✕</button>}</span>
              </div>
            );
          })}
          {mine.length === 0 && <div class="opt muted">Rien dans ta base. Cherche sur Open Food Facts ou ajoute-le.</div>}
        </div>
      )}
      {src === 'off' && (
        <>
          <button class="btn" style={{ height: 44 }} disabled={busy || !q.trim()} onClick={searchOff}>{busy ? 'Recherche…' : 'Chercher en ligne'}</button>
          {hits.length > 0 && (
            <div class="list">
              {hits.map((h, i) => (
                <button key={i} class="opt" onClick={() => openEdit(h)}>
                  <div>{h.name}<div class="muted">P {fr(h.food.p)} · L {fr(h.food.l)} · G {fr(h.food.g)} pour 100 g</div></div>
                  <span>{kcal(h.food.kcal)} kcal</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <button class="btn light" style={{ height: 44 }} onClick={() => openEdit()}>+ Ajouter à la main</button>

      <div class="kicker">Mes repas favoris</div>
      <div class="list">
        {state.favs.length === 0 && <div class="opt muted">Aucun favori : dans le Plan, ⋯ › Enregistrer en favori.</div>}
        {state.favs.map((f, i) => (
          <div key={i} class="opt">
            <div>{f.name}<div class="muted">{f.items.map(([a, g]) => `${a} ${g} g`).join(' · ')}</div></div>
            <span>{kcal(mealTotals({ name: '', items: f.items }).k)} kcal <button class="btn danger" style={{ height: 28, padding: '0 6px' }} aria-label={`Supprimer le favori ${f.name}`} onClick={() => onUpdate({ ...state, favs: state.favs.filter((_, k) => k !== i) }, 'Favori supprimé')}>✕</button></span>
          </div>
        ))}
      </div>

      {edit && (
        <Sheet title="Nouvel aliment" kicker="Valeurs pour 100 g" onClose={() => setEdit(null)} ok={{ label: 'Ajouter', disabled: !valid, onClick: save }}>
          <label class="field"><input aria-label="Nom" placeholder="Nom" value={edit.name} onInput={(e) => setEdit({ ...edit, name: e.currentTarget.value })} /></label>
          <div class="grid2">
            {([['k', 'kcal'], ['p', 'Protéines (g)'], ['l', 'Lipides (g)'], ['g', 'Glucides (g)']] as const).map(([key, label]) => (
              <label key={key} class="field"><input inputMode="decimal" aria-label={label} placeholder={label} value={edit[key]} onInput={(e) => setEdit({ ...edit, [key]: e.currentTarget.value })} /></label>
            ))}
          </div>
          {!valid && edit.k !== '' && <div class="err">Vérifie les valeurs (protéines + lipides + glucides ≤ 100 g).</div>}
          <div class="muted">État quand tu le pèses</div>
          <Seg label="État" value={edit.state} options={[['cru', 'Cru'], ['cuit', 'Cuit'], ['tel quel', 'Tel quel']]} onChange={(v) => setEdit({ ...edit, state: v })} />
          <div class="muted">Famille {edit.family ? '' : '(devinée)'}</div>
          <div class="pills">
            {FAMS.map((f) => <button key={f} class={`pill ${fam === f ? 'on' : ''}`} onClick={() => setEdit({ ...edit, family: f })}>{FAMILY_LABEL[f]}</button>)}
          </div>
        </Sheet>
      )}
      {scan && <Scanner onCode={onCode} onClose={() => setScan(false)} />}
    </div>
  );
}

function Scanner({ onCode, onClose }: { onCode: (c: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let stop: (() => void) | null = null;
    let alive = true;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const reader = new BrowserMultiFormatReader();
        const ctl = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current!, (res) => {
          if (res && alive) { alive = false; ctl.stop(); onCode(res.getText()); }
        });
        stop = () => ctl.stop();
        if (!alive) ctl.stop();
      } catch {
        setErr('Caméra indisponible. Autorise la caméra pour Mon plan dans Réglages iPhone, ou ajoute l’aliment à la main.');
      }
    })();
    return () => { alive = false; stop?.(); };
  }, []);
  return (
    <Sheet title="Scanner un code-barres" onClose={onClose}>
      {err ? <div class="banner" role="alert">{err}</div> : <video ref={video} class="video" playsInline muted />}
      <div class="muted">Vise le code-barres du paquet : la fiche Open Food Facts s'ouvre toute seule.</div>
    </Sheet>
  );
}
