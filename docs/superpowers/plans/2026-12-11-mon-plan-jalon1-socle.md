# Mon plan — Jalon 1 « Socle » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une web app installable sur l'iPhone de Pierre qui ouvre son plan v7 sur le repas du moment, permet de modifier un grammage, d'échanger, d'ajouter ou de retirer un aliment (aujourd'hui ou toujours) avec des totaux justes, alerte au-delà de 2 450 kcal, et garde ses données (sauvegarde et restauration en fichier).

**Architecture:** PWA statique. Toute la logique est en TypeScript pur dans `src/core/`, sans dépendance à l'interface, testée avec Vitest et portée depuis la maquette validée (maquette publiée en artefact). L'interface est en Preact dans `src/ui/` : elle ne fait qu'afficher l'état et appeler les fonctions du cœur. L'état est un seul objet JSON versionné, enregistré dans `localStorage`.

**Tech Stack:** Vite 6, TypeScript (strict), Preact, Vitest, Playwright (déjà installé dans l'environnement), vite-plugin-pwa ; hébergement Cloudflare Pages (gratuit, dépôt GitHub privé).

**Spec:** `docs/2026-12-11-app-plan-alimentaire-design.md` (et la maquette publiée : https://claude.ai/artifact/PYNxWXvc9sEKTVvc9vxcYY)

## Global Constraints

- Garde-fou : 2 450 kcal par jour au maximum, cheat meal et dimanche exclus (spec §2.6, §8).
- Objectifs par défaut : protéines ≥ 140 g ; lipides entre 45 et 75 g ; glucides ≈ 240 g les jours de repos (lun, mar WYS BODY, jeu, sam) et ≈ 300 g les jours de séance (mer WOD, ven HYROX), à ±10 %. Dimanche non contrôlé.
- Portions : protéine = 30 g de protéines ; féculent = 100 kcal ; légume = 100 g ; matière grasse = 45 kcal.
- Arrondi des grammes : au multiple de 5 g, 5 g au minimum ; au multiple de 10 g au-delà de 200 g (`rnd` de la maquette, ligne 757).
- Une protéine grasse (drapeau `fat = 1`) qui entre dans un repas retire 5 g d'huile de ce repas, sans descendre sous 0, et l'affiche (« Huile ajustée : 10 → 5 g »).
- Jamais proposés : Whey, Cannelle, Brocoli, Chou-fleur, Truite, Hareng, Maquereau, Sardines, Patate douce.
- Vocabulaire : Déjeuner = matin, Dîner = midi, Souper = soir ; « Scampis » ; séance « HYROX » (jamais « Aerox »).
- Le plan v7 est pré-chargé et reste récupérable (« Revenir au plan v7 »). Il n'y a pas d'import Excel.
- Totaux de l'app = Excel v7 à ±1 kcal par jour : Lun 2 141, Mar 2 199, Mer 2 427, Jeu 2 181, Ven 2 361, Sam 2 126, Dim 2 172 (cheat meal de 1 000 kcal compris).
- Esthétique Apple : police système, fond blanc ou noir, coins arrondis, un seul accent ; les couleurs passent par les variables CSS de la maquette (`--bg --card --l1 … --warn`), avec les thèmes clair et sombre.
- Interface en français, nombres au format belge (`2 427 kcal`, virgule décimale).
- Budget : 0 €.

## Review Focus

1. **Saisie de grammes à l'iPhone** : « 12,5 », « 12.5 », un champ vide, « 0 », « 99999 ». Attendu : la virgule est acceptée ; un champ vide ou 0 garde l'ancienne valeur ; la valeur est plafonnée à 2 000 g. Test dans la Task 3 (`parseGrams`).
2. **Passage de minuit, app restée ouverte** : un changement « aujourd'hui seulement » d'hier ne doit pas s'afficher le lendemain. La date est recalculée au retour au premier plan (`visibilitychange`). Test dans la Task 3 (override daté) et la Task 5 (e2e avec horloge simulée).
3. **Aliment absent de la table** (sauvegarde ancienne ou abîmée) : les totaux ne deviennent jamais `NaN` ; l'aliment compte pour 0 et porte la mention « valeurs inconnues ». Test dans la Task 1.
4. **Stockage indisponible ou plein** (navigation privée, quota) : l'app fonctionne quand même et affiche une fois « Sauvegarde impossible sur cet appareil — exporte ton plan ». Test dans la Task 3.
5. **Import d'une sauvegarde invalide ou d'une autre version** : rien n'est écrasé tant que le fichier n'est pas validé ; message clair en cas de refus. Test dans la Task 3.

---

## Feuille de route (6 jalons, chacun utilisable seul)

| Jalon | Contenu (spec) | Plan détaillé |
|---|---|---|
| **1. Socle** | Plan v7 pré-chargé, jour et repas du moment, grammes, échange iso-portions, ajouter / retirer, aujourd'hui / toujours, garde-fou et objectifs, sauvegarde / restauration / retour v7, PWA installable hors ligne, mise en ligne | **ce document** |
| 2. Semaine & séance | Fiche séance (type, heure, aujourd'hui / toujours), menu d'un autre jour, onglet Semaine, Réglages des objectifs, apparence Auto / Clair / Sombre | à écrire après le jalon 1 |
| 3. Courses | Liste sur 1 à 28 jours, poids crus à acheter, rayons Colruyt, pièces, « À la maison », partage iOS | idem |
| 4. Repas | Menu ⋯, imprévu (liste de ~40 plats + saisie libre, rééquilibrage), favoris, varier | idem |
| 5. Performance | Compléments (créatine, D3, oméga-3, magnésium calculé, électrolytes), course HYROX J-2 → J+1, bilan toutes les 2 semaines | idem |
| 6. Base d'aliments | CIQUAL embarqué, recherche Open Food Facts, scan de code-barres (`@zxing/browser`, car Safari n'a pas `BarcodeDetector`), saisie libre « ma base » | idem |

Chaque jalon se termine par une version mise en ligne que Pierre utilise pour de vrai avant de lancer le suivant.

## Prérequis (actions de Pierre, ≈ 15 min, avant la Task 7)

1. Créer un dépôt GitHub **privé** `mon-plan` et l'ajouter à la session Claude Code. Ce dépôt est privé parce que GitHub Pages gratuit exige un dépôt public, et le plan alimentaire n'a pas à l'être.
2. Créer un compte Cloudflare (gratuit), puis Workers & Pages › Créer › Pages › Connecter le dépôt `mon-plan`, avec la commande de build `npm run build` et le dossier `dist`.

## File Structure

```
mon-plan/
  package.json  vite.config.ts  tsconfig.json  playwright.config.ts  index.html
  public/  icon-192.png  icon-512.png  apple-touch-icon.png
  src/
    data/plan-v7.json        ← données du plan v7 (F : 71 aliments, D : 7 jours)
    core/
      types.ts               ← Food, Item, Meal, Day, Totals, AppState, Goals
      foods.ts               ← table des aliments, EXCL, FAMILIES, état cru/cuit
      nutrition.ts           ← totaux d'un aliment, d'un repas, d'un jour
      swap.ts                ← rnd, isoGrams, candidates, swapItem
      dates.ts               ← weekdayIndex, isoDate, currentMealIndex
      store.ts               ← état, effectiveDay, applyEdit, persistance, export / import, reset
      goals.ts               ← checkDay, suggestFix
    ui/
      App.tsx  Today.tsx  MealCard.tsx  ItemSheet.tsx  Settings.tsx  theme.css  format.ts
    main.tsx
  tests/
    core/*.test.ts           ← Vitest
    e2e/*.spec.ts            ← Playwright (viewport iPhone 390×844)
```

---

### Task 1: Projet, données v7 et totaux

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx` (page vide), `src/data/plan-v7.json`, `src/core/types.ts`, `src/core/foods.ts`, `src/core/nutrition.ts`
- Test: `tests/core/nutrition.test.ts`

**Interfaces:**
- Produces:
  - `type Family = 'prot'|'fec'|'leg'|'fruit'|'lait'|'mg'|'autre'`
  - `interface Food { kcal: number; p: number; l: number; g: number; family: Family; fat: 0|1; state: string }` (valeurs pour 100 g ; tableau `[kcal,p,l,g,family,fat,state]` du JSON converti au chargement)
  - `type Item = [name: string, grams: number]`
  - `interface Meal { name: string; items: Item[]; note?: string; cheat?: number }`
  - `interface Day { name: string; type: string; meals: Meal[] }`
  - `interface Totals { k: number; p: number; l: number; c: number; cheat: number; unknown: string[] }`
  - `FOODS: Record<string, Food>`, `PLAN_V7: Day[]` (index 0 = Lundi), `EXCL: string[]`
  - `itemTotals(name: string, grams: number, foods?: Record<string, Food>): Totals`
  - `mealTotals(meal: Meal, foods?): Totals`, `dayTotals(day: Day, foods?): Totals`

- [ ] **Step 1: Initialiser le projet** : `npm create vite@latest mon-plan -- --template preact-ts`, puis ajouter `vitest` et `@playwright/test` (la version doit correspondre au Playwright déjà installé ; sinon, lancer avec `executablePath: '/opt/pw-browsers/chromium'`). Les données du plan v7 sont dans `src/data/plan-v7.json`. Le cheat meal du dimanche y est déjà encodé : `{ "name": "Cheat meal (12 h 30)", "items": [], "cheat": 1000 }`.

- [ ] **Step 2: Écrire les tests qui échouent**

```ts
test('chaque jour v7 égale l’Excel à ±1 kcal', () => {
  const xl = [2141, 2199, 2427, 2181, 2361, 2126, 2172];
  PLAN_V7.forEach((d, i) => { const t = dayTotals(d); expect(Math.abs(t.k + t.cheat - xl[i])).toBeLessThanOrEqual(1); });
});
test('macros du mercredi = Excel à ±1 g', () => {
  const t = dayTotals(PLAN_V7[2]);
  expect(Math.abs(t.p - 157)).toBeLessThanOrEqual(1); expect(Math.abs(t.l - 60)).toBeLessThanOrEqual(1); expect(Math.abs(t.c - 300)).toBeLessThanOrEqual(1);
});
test('aliment inconnu : 0 et signalé, jamais NaN', () => {
  const t = mealTotals({ name: 'x', items: [['Inconnu', 100], ['Banane', 120]] });
  expect(Number.isNaN(t.k)).toBe(false); expect(t.unknown).toEqual(['Inconnu']);
});
test('aucun aliment exclu dans la table', () => { EXCL.forEach((n) => expect(Object.keys(FOODS).some((f) => f.includes(n))).toBe(false)); });
```

- [ ] **Step 3: Lancer** `npx vitest run tests/core/nutrition.test.ts` → échec, modules absents.
- [ ] **Step 4: Implémenter** `types.ts`, `foods.ts`, `nutrition.ts` (port de `it`, `sumItems` et `sumDay`, lignes 758 à 760 de la maquette).
- [ ] **Step 5: Lancer les tests** → PASS.
- [ ] **Step 6: Commit** `feat: données v7 et calcul des totaux`

### Task 2: Moteur d'échange

**Files:**
- Create: `src/core/swap.ts`
- Test: `tests/core/swap.test.ts`

**Interfaces:**
- Consumes: `FOODS`, `Meal`, `Item`, `EXCL` (Task 1)
- Produces:
  - `rnd(g: number): number`
  - `isoGrams(oldName: string, oldGrams: number, newName: string, foods?): number` (maquette ligne 775 : protéine → protéines égales ; légume → même poids ; sinon kcal égales ; puis `rnd`)
  - `candidates(oldName: string, foods?): string[]` (même famille, sans `EXCL` ni l'aliment lui-même, triés par nom)
  - `swapItem(meal: Meal, index: number, newName: string, grams?: number): { meal: Meal; oilNote?: string }`

- [ ] **Step 1: Écrire les tests qui échouent**

```ts
test('PDT 250 g → pâtes complètes ≈ 50 g', () => { expect(isoGrams('Pommes de terre / grenailles', 250, 'Pâtes complètes')).toBe(50); });
test('poulet 110 g → saumon : protéines égales', () => { const g = isoGrams('Filet de poulet', 110, 'Saumon'); expect(Math.abs(g * FOODS['Saumon'].p - 110 * FOODS['Filet de poulet'].p) / 100).toBeLessThan(2.5); });
test('rnd', () => { expect(rnd(2)).toBe(5); expect(rnd(47)).toBe(45); expect(rnd(234)).toBe(230); });
test('candidats : même famille, sans exclus', () => { const c = candidates('Filet de poulet'); expect(c).not.toContain('Filet de poulet'); c.forEach((n) => expect(FOODS[n].family).toBe('prot')); expect(c.some((n) => /Truite|Maquereau/.test(n))).toBe(false); });
test('protéine grasse : −5 g d’huile + note', () => {
  const m = { name: 'Dîner', items: [['Filet de poulet', 110], ["Huile d'olive", 10]] as Item[] };
  const r = swapItem(m, 0, 'Saumon'); expect(r.meal.items[1][1]).toBe(5); expect(r.oilNote).toBe('Huile ajustée : 10 → 5 g');
});
test('protéine grasse sans huile : aucune note, rien sous 0', () => { const r = swapItem({ name: 'x', items: [['Filet de poulet', 110]] }, 0, 'Saumon'); expect(r.oilNote).toBeUndefined(); });
test('grammes imposés respectés', () => { expect(swapItem({ name: 'x', items: [['Riz complet', 60]] }, 0, 'Riz blanc / basmati', 70).meal.items[0]).toEqual(['Riz blanc / basmati', 70]); });
```

Noms exacts dans `plan-v7.json` : `Saumon`, `Huile d'olive` (apostrophe droite), `Pommes de terre / grenailles`, `Pâtes complètes`, `Riz blanc / basmati`. Dans les tests, écrire `Huile d'olive` avec l'apostrophe droite.

- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Implémenter** `swap.ts`. L'huile visée est le premier aliment du repas de famille `mg` dont le nom contient « Huile ».
- [ ] **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `feat: échange iso-portions`

### Task 3: État, dates et sauvegarde

**Files:**
- Create: `src/core/dates.ts`, `src/core/store.ts`
- Test: `tests/core/store.test.ts`, `tests/core/dates.test.ts`

**Interfaces:**
- Consumes: `Day`, `PLAN_V7` (Task 1)
- Produces:
  - `weekdayIndex(d: Date): number` (Lundi = 0 : `(d.getDay() + 6) % 7`) ; `isoDate(d: Date): string` (date locale `YYYY-MM-DD`)
  - `mealTime(name: string): number` (minutes ; lit « 7 h », « 15 h 15 », « 12 h 30 » dans le nom ; « 15 h–15 h 30 » donne 15:00 ; sans heure : Dîner 12:30, Souper 19:30, autre 12:00)
  - `currentMealIndex(day: Day, now: Date): number` (dernier repas dont l'heure ≤ maintenant + 30 min ; avant le premier repas → 0)
  - `parseGrams(input: string, previous: number): number` (virgule ou point ; vide ou ≤ 0 → `previous` ; plafond 2 000)
  - `interface AppState { version: 1; plan: Day[]; overrides: Record<string, Day>; goals: Goals; theme: 'auto'|'light'|'dark' }`
  - `initialState(): AppState`
  - `effectiveDay(s: AppState, date: Date): Day` (renvoie `overrides[isoDate]` s'il existe, sinon `plan[weekdayIndex]`)
  - `applyEdit(s: AppState, date: Date, day: Day, scope: 'today'|'always'): AppState` (immuable ; « always » écrit dans `plan[weekday]` et supprime l'override de cette date ; « today » écrit l'override ; les overrides de plus de 7 jours sont purgés à chaque écriture)
  - `resetToV7(s: AppState): AppState` (plan et overrides remis à zéro ; objectifs et thème conservés)
  - `load(storage?: Storage): { state: AppState; storageOk: boolean }`, `save(s: AppState, storage?: Storage): boolean` (clé `monplan.v1` ; `false` si une exception est levée)
  - `exportJson(s: AppState): string`, `importJson(text: string): { ok: true; state: AppState } | { ok: false; error: string }`

- [ ] **Step 1: Écrire les tests qui échouent** (en plus des cas évidents de `weekdayIndex` et `isoDate`) :

```ts
test('aujourd’hui seulement : le plan ne bouge pas, le lendemain non plus', () => {
  const s0 = initialState(); const lun = new Date(2026, 11, 14, 9); const d = structuredClone(effectiveDay(s0, lun)); d.meals[0].items[0][1] = 999;
  const s1 = applyEdit(s0, lun, d, 'today');
  expect(effectiveDay(s1, lun).meals[0].items[0][1]).toBe(999);
  expect(s1.plan[0].meals[0].items[0][1]).not.toBe(999);
  expect(effectiveDay(s1, new Date(2026, 11, 21, 9)).meals[0].items[0][1]).not.toBe(999);
});
test('toujours : tous les lundis', () => { /* applyEdit 'always' → effectiveDay(lundi suivant) voit 999 */ });
test('parseGrams', () => { expect(parseGrams('12,5', 50)).toBe(12.5); expect(parseGrams('', 50)).toBe(50); expect(parseGrams('0', 50)).toBe(50); expect(parseGrams('99999', 50)).toBe(2000); });
test('currentMealIndex', () => { const lun = PLAN_V7[0]; expect(currentMealIndex(lun, new Date(2026, 11, 14, 6))).toBe(0); expect(currentMealIndex(lun, new Date(2026, 11, 14, 12, 10))).toBe(2); expect(currentMealIndex(lun, new Date(2026, 11, 14, 22))).toBe(4); });
test('stockage qui lève une exception : save → false, load → état initial + storageOk false', () => { /* faux Storage dont setItem/getItem lèvent */ });
test('import invalide : refusé, message clair', () => { expect(importJson('{"foo":1}')).toEqual({ ok: false, error: 'Ce fichier n’est pas une sauvegarde Mon plan.' }); expect(importJson('pas du json').ok).toBe(false); });
test('import d’une version inconnue : refusé', () => { expect(importJson(JSON.stringify({ ...initialState(), version: 2 })).ok).toBe(false); });
test('aller-retour export → import identique', () => { const s = initialState(); const r = importJson(exportJson(s)); expect(r.ok && r.state).toEqual(s); });
test('resetToV7 garde les objectifs', () => { /* goals modifiés conservés, plan === PLAN_V7 */ });
```

- [ ] **Step 2: Lancer** → FAIL.
- [ ] **Step 3: Implémenter** `dates.ts` et `store.ts`. `importJson` vérifie `version === 1`, la présence de 7 jours, et que chaque aliment est un couple (texte, nombre).
- [ ] **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `feat: état, dates, sauvegarde et restauration`

### Task 4: Garde-fou et objectifs

**Files:**
- Create: `src/core/goals.ts`
- Test: `tests/core/goals.test.ts`

**Interfaces:**
- Consumes: `dayTotals` (Task 1), `Day`
- Produces:
  - `interface Goals { limit: number; p: number; lmin: number; lmax: number; grest: number; gtrain: number }`, `DEFAULT_GOALS = { limit: 2450, p: 140, lmin: 45, lmax: 75, grest: 240, gtrain: 300 }`
  - `isTrainingType(type: string): boolean` (vrai pour WOD, HYROX, Team WOD, Course ; faux pour WYS BODY et Repos)
  - `checkDay(day: Day, goals: Goals): { totals: Totals; skip: boolean; over: boolean; pOk: boolean; lOk: boolean; gOk: boolean; gTarget: number }` (`skip` si le jour a un cheat meal)
  - `suggestFix(day: Day, limit: number): { mealIndex: number; itemIndex: number; name: string; meal: string; newGrams: number; text: string } | null` (port de `fix`, ligne 919 : premier féculent en partant du dernier repas, réduction arrondie au multiple de 5 g supérieur ; texte « −20 g de Riz blanc / basmati au Souper »)

- [ ] **Step 1: Écrire les tests qui échouent** :
  - les 6 jours de lundi à samedi du v7 ne dépassent pas la limite, et `suggestFix` renvoie `null` ;
  - mercredi + 150 g de pommes de terre au souper → `over`, et la suggestion ramène le jour à ≤ 2 450 ;
  - mardi (WYS BODY) → `gTarget` 240 ; vendredi (HYROX) → 300 ;
  - dimanche → `skip: true`, tout est OK ;
  - un jour sans féculent qui dépasse → `null`.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter.** **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `feat: garde-fou et objectifs`

### Task 5: Écran « Aujourd'hui » et fiche aliment

**Files:**
- Create: `src/ui/App.tsx`, `src/ui/Today.tsx`, `src/ui/MealCard.tsx`, `src/ui/ItemSheet.tsx`, `src/ui/format.ts`, `src/ui/theme.css`, `playwright.config.ts`
- Modify: `src/main.tsx`
- Test: `tests/e2e/today.spec.ts`

**Interfaces:**
- Consumes: toutes les fonctions du cœur (Tasks 1 à 4)
- Produces:
  - `fr(n: number): string` (`2 427`, avec une espace fine insécable) ;
  - le composant `<App/>`, propriétaire de l'état, qui appelle `save()` après chaque `applyEdit`.

Le rendu suit la maquette : en-tête jour et séance, barre des totaux avec kcal / P / L / G (orange si hors objectif), cartes repliables avec le repas du moment ouvert, chaque aliment avec grammes, état (cru / cuit / égoutté) et kcal. Un toucher sur un aliment ouvre une fiche avec le champ grammes (`inputmode="decimal"`), les remplaçants (`candidates` avec `isoGrams`), « Aujourd'hui seulement » ou « Toujours » (aujourd'hui par défaut) et « Retirer ». « + Ajouter un aliment » ouvre la même fiche en mode ajout. Si le garde-fou est dépassé, une bannière orange affiche la suggestion avec un bouton « Appliquer ». La date est recalculée à `visibilitychange`. Les variables de `theme.css` sont reprises de l'objet `THEMES` de la maquette : clair, plus sombre via `prefers-color-scheme` (le choix manuel viendra au jalon 2).

- [ ] **Step 1: Écrire les tests e2e qui échouent** (viewport 390×844, horloge simulée avec `page.clock.setFixedTime`) :
  - lundi 14/12/2026 à 12 h 10 → titre « Lundi », la carte « Dîner » est ouverte, total « 2 141 kcal » ;
  - lundi, souper : toucher « Pommes de terre / grenailles » → choisir « Pâtes complètes » → le grammage proposé est affiché, le total change, recharger la page → le changement est toujours là ;
  - même échange en « Aujourd'hui seulement », avancer l'horloge au lendemain et déclencher `visibilitychange` → le jour suivant n'est pas modifié ;
  - mercredi : pommes de terre du souper + 150 g → bannière orange, « Appliquer » → total ≤ 2 450 et la bannière disparaît.
- [ ] **Step 2: Lancer** `npx playwright test tests/e2e/today.spec.ts --trace off` → FAIL.
- [ ] **Step 3: Implémenter les composants.**
- [ ] **Step 4: Lancer** → PASS. Faire des captures en clair et en sombre (`emulateMedia({ colorScheme: 'dark' })`) et les comparer à la maquette à l'œil.
- [ ] **Step 5: Commit** `feat: écran Aujourd'hui et fiche aliment`

### Task 6: Réglages minimum (sauvegarde, restauration, retour v7)

**Files:**
- Create: `src/ui/Settings.tsx`
- Modify: `src/ui/App.tsx` (barre d'onglets : Aujourd'hui, Réglages)
- Test: `tests/e2e/settings.spec.ts`

**Interfaces:**
- Consumes: `exportJson`, `importJson`, `resetToV7`, `load` (Task 3)

Fonctions de l'écran :
- « Exporter mon plan » : télécharge `mon-plan-AAAA-MM-JJ.json`, via le partage iOS si `navigator.canShare({ files })`.
- « Restaurer une sauvegarde » : `<input type="file" accept=".json,application/json">`, puis confirmation, puis remplacement de l'état ; en cas d'erreur, le message d'`importJson` s'affiche et rien n'est remplacé.
- « Revenir au plan v7 » : confirmation, puis `resetToV7`.
- Si `storageOk === false` : bandeau « Sauvegarde impossible sur cet appareil — exporte ton plan ».

- [ ] **Step 1: Écrire les tests e2e qui échouent** :
  - modifier un grammage, exporter, revenir au plan v7 (le total revient à celui de l'Excel), restaurer le fichier exporté → la modification revient ;
  - restaurer un fichier `{"foo":1}` → message d'erreur, le plan ne change pas.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Implémenter.** **Step 4: Lancer** → PASS.
- [ ] **Step 5: Commit** `feat: sauvegarde, restauration, retour au plan v7`

### Task 7: PWA installable, hors ligne, mise en ligne

**Files:**
- Modify: `vite.config.ts` (vite-plugin-pwa : `registerType: 'autoUpdate'`, mise en cache de tous les fichiers du build), `index.html` (`apple-mobile-web-app-capable`, `apple-touch-icon`, `viewport-fit=cover`, `theme-color` clair et sombre)
- Create: `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` (fond de couleur d'accent, symbole sobre)
- Test: `tests/e2e/offline.spec.ts`

**Interfaces:**
- Manifeste : `name: 'Mon plan'`, `short_name: 'Mon plan'`, `display: 'standalone'`, `lang: 'fr-BE'`.

- [ ] **Step 1: Écrire le test e2e qui échoue** : sur le build servi par `vite preview`, première visite, attente du service worker, `context.setOffline(true)`, rechargement → « Aujourd'hui » s'affiche avec son total.
- [ ] **Step 2: Lancer** → FAIL. **Step 3: Configurer.** **Step 4: Lancer** → PASS, et la suite complète (`npx vitest run && npx playwright test --trace off`) → PASS.
- [ ] **Step 5: Commit et push** sur `main` ; Cloudflare Pages publie. Ouvrir l'URL `*.pages.dev`, vérifier que la page se charge.
- [ ] **Step 6: Vérification par Pierre sur son iPhone** :
  - Safari → Partager → « Sur l'écran d'accueil » ;
  - l'app s'ouvre en plein écran sur le repas du moment ;
  - en mode avion, elle s'ouvre toujours ;
  - un échange fait reste là après la fermeture de l'app ;
  - export d'une sauvegarde dans Fichiers.

---

## Challenge — failles et risques assumés

- **Données sur un seul appareil.** Si Pierre efface les données de Safari ou change d'iPhone, tout est perdu sauf l'export. Parade au jalon 1 : export manuel. À ajouter au jalon 2 : rappel discret « Dernière sauvegarde il y a 14 jours ».
- **Safari et le stockage.** Les apps ajoutées à l'écran d'accueil ne sont pas soumises à l'effacement après 7 jours sans visite, mais leur stockage est séparé de celui de Safari. Il faut donc ouvrir l'app depuis l'icône, et non depuis Safari, sinon les données ne sont pas les mêmes. À expliquer à Pierre lors de l'installation.
- **Scan de code-barres sur iPhone** (jalon 6) : la caméra redemande souvent la permission en mode écran d'accueil. C'est une limite d'iOS, pas un bug.
- **Taille du projet.** Les jalons 2 à 6 représentent environ 3 fois le jalon 1. La règle est de mettre en ligne et d'utiliser chaque jalon avant d'écrire le plan du suivant, car l'usage réel décidera des priorités mieux que la maquette.
- **Coût.** 0 € : Cloudflare Pages et un dépôt privé GitHub sont gratuits. Un nom de domaine (≈ 10 €/an) est facultatif.
