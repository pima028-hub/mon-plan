import { FOODS } from './foods';
import { OIL } from './courses';
import { isoGrams } from './swap';
import type { Item, Meal } from './types';

export const VPOOL: Record<string, string[]> = {
  prot: ['Filet de poulet', 'Escalope de dinde', 'Bœuf rumsteck / steak', 'Bœuf haché 5 %', 'Filet mignon de porc', 'Cabillaud / colin', 'Scampis / crevettes', 'Saumon', 'Thon au naturel', 'Tofu ferme'],
  fec: ['Riz blanc / basmati', 'Pommes de terre / grenailles', 'Pâtes complètes', 'Riz complet', 'Quinoa', 'Semoule couscous', 'Boulgour', 'Pâtes blanches', 'Gnocchi'],
  legu: ['Lentilles', 'Pois chiches', 'Petits pois', 'Maïs (conserve)'],
  bfec: ['Muesli', "Flocons d'avoine"],
  leg: ['Haricots verts', 'Courgette', 'Poêlée de légumes surgelée nature', 'Ratatouille Boni (conserve)', 'Carottes', 'Épinards', 'Poivrons', 'Champignons', 'Légumes cuits (moyenne)'],
  fruit: ['Banane', 'Fruits des bois', 'Pomme', 'Poire', 'Kiwi', 'Ananas', 'Mangue', 'Orange'],
  lait: ['Skyr Yoplait', 'Yaourt grec 0 %', 'Fromage blanc 0 %'],
};

export function vgroup(n: string): string | null {
  const f = FOODS[n];
  if (!f) return null;
  if (VPOOL.legu.includes(n)) return 'legu';
  if (VPOOL.bfec.includes(n)) return 'bfec';
  if (VPOOL[f.family]?.includes(n)) return f.family;
  return null;
}

const short1 = (n: string) => n.split(' / ')[0].replace(' (conserve)', '').replace(' surgelée nature', '');

/** Jusqu'à 3 versions différentes du repas, sans aliments exclus. `seed` fait tourner les idées. */
export function variants(meal: Meal, seed: number, excl: string[]): { items: Item[]; changes: string[] }[] {
  const out: { items: Item[]; changes: string[] }[] = [];
  const used = new Set<string>();
  const banned = (n: string) => excl.some((e) => n.toLowerCase().includes(e.toLowerCase()));
  for (let k = 0; k < 3; k++) {
    const items: Item[] = structuredClone(meal.items);
    const changes: string[] = [];
    let oil = 0;
    items.forEach((x, i) => {
      const g = vgroup(x[0]);
      if (!g) return;
      if (g === 'leg' && (k + i) % 2 === 1) return;
      const pool = VPOOL[g].filter((n) => n !== x[0] && FOODS[n] && !items.some((y) => y[0] === n) && !banned(n));
      if (!pool.length) return;
      const to = pool[(seed * 5 + k * 3 + i * 7) % pool.length];
      if (g === 'prot' && FOODS[x[0]].fat !== FOODS[to].fat) oil += FOODS[to].fat ? -5 : 5;
      const gr = isoGrams(x[0], x[1], to);
      changes.push(`${short1(x[0])} → ${short1(to)}`);
      x[0] = to; x[1] = gr;
    });
    if (oil) { const o = items.find((x) => x[0] === OIL); if (o) o[1] = Math.max(0, o[1] + oil); }
    const key = items.map((x) => x[0]).join('|');
    if (!changes.length || used.has(key)) continue;
    used.add(key);
    out.push({ items, changes });
  }
  return out;
}

export const favName = (items: Item[]): string =>
  items.filter(([n]) => FOODS[n] && (FOODS[n].family === 'prot' || FOODS[n].family === 'fec')).slice(0, 3).map(([n]) => n.split(' / ')[0]).join(' · ') || 'Repas';
