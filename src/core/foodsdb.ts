import type { Family, Food } from './types';

/** Famille devinée d'après les macros (corrigeable par Pierre). */
export function guessFamily(k: number, p: number, l: number): Family {
  if (k <= 0) return 'autre';
  if (p * 4 >= 0.4 * k) return 'prot';
  if (l * 9 >= 0.5 * k) return 'mg';
  if (k < 60) return 'leg';
  return 'fec';
}

/** Valeurs pour 100 g → aliment ; `fat` si protéine avec plus de 8 g de lipides. */
export function makeFood(k: number, p: number, l: number, g: number, family: Family, state: string): Food {
  return { kcal: k, p, l, g, family, fat: family === 'prot' && l > 8 ? 1 : 0, state };
}

export interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_fr?: string;
  brands?: string;
  nutriments?: Record<string, number | string | undefined>;
}

const num = (x: unknown) => (typeof x === 'number' ? x : parseFloat(String(x ?? '').replace(',', '.')));

/** Produit Open Food Facts → nom affiché + aliment (null si les valeurs pour 100 g manquent). */
export function offToFood(p: OffProduct): { name: string; food: Food } | null {
  const n = p.nutriments ?? {};
  let k = num(n['energy-kcal_100g']);
  if (!Number.isFinite(k)) { const kj = num(n['energy_100g']); if (Number.isFinite(kj)) k = kj / 4.184; }
  const pr = num(n['proteins_100g']); const l = num(n['fat_100g']); const g = num(n['carbohydrates_100g']);
  if (![k, pr, l, g].every(Number.isFinite)) return null;
  const base = (p.product_name_fr || p.product_name || '').trim();
  if (!base) return null;
  const brand = (p.brands || '').split(',')[0].trim();
  const name = brand && !base.toLowerCase().includes(brand.toLowerCase()) ? `${base} (${brand})` : base;
  const r = (x: number) => Math.round(x * 10) / 10;
  return { name, food: makeFood(Math.round(k), r(pr), r(l), r(g), guessFamily(k, pr, l), 'tel quel') };
}

const OFF = 'https://world.openfoodfacts.org';
const FIELDS = 'code,product_name,product_name_fr,brands,nutriments';

async function getJson(url: string, ms = 8000): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally { clearTimeout(t); }
}

export async function offSearch(q: string): Promise<{ name: string; food: Food }[]> {
  const url = `${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&lc=fr&cc=be&fields=${FIELDS}`;
  const d = (await getJson(url)) as { products?: OffProduct[] };
  return (d.products ?? []).map(offToFood).filter((x): x is { name: string; food: Food } => !!x);
}

export async function offBarcode(code: string): Promise<{ name: string; food: Food } | null> {
  const d = (await getJson(`${OFF}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`)) as { status?: number; product?: OffProduct };
  return d.product ? offToFood(d.product) : null;
}
