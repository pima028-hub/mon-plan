import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

interface Props {
  title: string;
  kicker?: string;
  onClose: () => void;
  /** Bouton de droite (« OK ») ; absent = seulement « Fermer ». */
  ok?: { label?: string; disabled?: boolean; onClick: () => void };
  children: ComponentChildren;
}

export function Sheet({ title, kicker, onClose, ok, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div class="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} class="sheet scroll" role="dialog" aria-modal="true" aria-label={title}>
        <div class="grab" />
        <div class="row">
          <button class="btn light" onClick={onClose}>{ok ? 'Annuler' : 'Fermer'}</button>
          {ok && <button class="btn" disabled={ok.disabled} style={{ opacity: ok.disabled ? 0.4 : 1 }} onClick={() => !ok.disabled && ok.onClick()}>{ok.label ?? 'OK'}</button>}
        </div>
        <div>
          {kicker && <div class="kicker">{kicker}</div>}
          <h2>{title}</h2>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <div class="seg" role="radiogroup" aria-label={label} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map(([v, l]) => (
        <button key={v} role="radio" aria-checked={value === v} class={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function Stepper({ value, onMinus, onPlus, label }: { value: string; onMinus: () => void; onPlus: () => void; label: string }) {
  return (
    <div class="stepper">
      <button aria-label={`${label} moins`} onClick={onMinus}>−</button>
      <b>{value}</b>
      <button aria-label={`${label} plus`} onClick={onPlus}>+</button>
    </div>
  );
}
