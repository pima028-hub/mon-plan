# Mon plan — Jalons 2 à 6 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Compléter l'app jusqu'au périmètre de la maquette validée : semaine et séance, courses, repas (⋯, imprévu, favoris, varier), performance (compléments, course HYROX, bilan), base d'aliments (Open Food Facts, scan, saisie libre).

**Architecture:** Même découpage que le jalon 1 : logique pure dans `src/core/` (Vitest), interface Preact dans `src/ui/` (Playwright). La logique de référence est celle de la maquette (`reference/maquette_main_template.html` dans le zip de session, artefact https://claude.ai/artifact/PYNxWXvc9sEKTVvc9vxcYY) ; on la porte, on ne la réinvente pas.

**Spec:** `docs/2026-12-11-app-plan-alimentaire-design.md` §8 et suivants.

## Global Constraints

Celles du jalon 1, plus :
- État `version: 2`. Une sauvegarde `version: 1` est migrée (champs nouveaux = valeurs par défaut), jamais refusée.
- Tout changement « aujourd'hui seulement » ne vaut que pour la date du jour ; un autre jour affiche le plan de la semaine.
- Imprévu : toujours « aujourd'hui seulement » ; rééquilibrage = huile (jusqu'à 5 g) puis féculents (jusqu'à 40 % de la portion), repas suivants d'abord, du dernier vers l'imprévu (repas précédents si l'imprévu est le dernier) ; protéines jamais touchées ; jour avec imprévu = macros non contrôlées.
- Course HYROX : J-2, J-1, J : céréales complètes → blanches et légumineuses → riz blanc (kcal égales), légumes > 150 g → max(150, 50 %), puis les 2 plus gros féculents principaux complétés jusqu'à limite − 20 kcal ; glucides visés = séance × 1,1 arrondi à 10 g ; J+1 : +1 portion (100 kcal) sur le plus gros féculent si la limite le permet. Jamais au-dessus de la limite.
- Compléments : créatine 5 g tous les jours ; D3 1 000 UI d'octobre à avril ; oméga-3 2 gélules si < 2 repas avec saumon sur 7 jours ; magnésium si moyenne < 400 mg/j, dose = écart arrondi au 50 supérieur, entre 100 et 250 mg ; électrolytes le jour J ; caféine 150 mg jours de séance, désactivée par défaut. Pas de stock, pas de case à cocher.
- Courses : poids crus (viande cuite ×1,3, poisson ×1,25), banane 120 g / pomme 150 g / œuf 55 g → pièces, huile → ml (÷ 0,92), arrondi 50 g / 50 ml, ≥ 1 000 g en kg ; rayons Fruits & légumes / Boucherie & poissonnerie / Produits frais / Épicerie ; « À la maison » soustrait ; partage iOS sinon presse-papier. Période : départ aujourd'hui à J+6, 1 à 28 jours.
- Bilan (2 semaines) : perf en baisse → +1 portion féculent jours de séance ; taille ≥ +0,5 cm → −1 portion jours de repos ; poids ≤ −1 kg → +1 portion jours de repos ; sinon rien.
- Open Food Facts : appelé depuis l'iPhone (`world.openfoodfacts.org`, CORS ouvert) ; hors ligne → message clair, la saisie libre reste possible.

## Review Focus

1. Sauvegarde v1 restaurée après la mise à jour → migrée sans perte (test store).
2. Imprévu puis « toujours » sur un autre repas le même jour → l'imprévu reste limité au jour (test store/imprevu).
3. Course réglée puis supprimée → plus aucun jour adapté (test race).
4. Courses sur une période qui traverse la semaine suivante avec des changements « aujourd'hui seulement » → seul le jour concerné les prend (test courses).
5. Open Food Facts lent ou hors ligne → pas de blocage, message, saisie libre (test e2e avec route bloquée).

## Tâches

### Task 8 : État v2, séance du jour, menu d'un autre jour
- `core/types.ts` : `Session { on: boolean; type: string; time: number }`, `Race { date: string; time: number }`, `Supp`, `Fav`, `BilanEntry`, `AppState v2` (`sessions: Session[7]`, `sessOverrides`, `race`, `excl`, `customFoods`, `favs`, `supps`, `home`, `hist`, `lastExport`).
- `core/session.ts` : `parseSession(type)`, `sessionFor(s, date)`, `isTrainingSession(sess)`, `sessionLabel`.
- `store.ts` : `migrate(v1|v2)`, `effectiveDay` prend la course en compte.
- `goals.ts` : `checkDay(day, goals, ctx)` avec `ctx.training`, `ctx.raceLoad`, jour avec imprévu non contrôlé.
- UI : fiche séance (repos/séance, type, heure ±15 min, aujourd'hui/toujours, horaires des collations), « Prendre le menu d'un autre jour ».
- Tests : migration v1 → v2, séance du jour vs toujours, glucides visés selon la séance.

### Task 9 : Onglet Semaine et Réglages complets
- Semaine : moyenne kcal (cheat meal compris), protéines/jour, jours hors objectif, toucher un jour l'ouvre.
- Réglages : objectifs ±, liste des exclusions (retirer, ajouter), apparence Auto/Clair/Sombre, rappel « dernière sauvegarde il y a N jours ».
- Barre d'onglets : Plan · Semaine · Courses · Aliments ; Réglages par l'icône en haut à droite.

### Task 10 : Courses
- `core/courses.ts` : `shoppingList(s, start: Date, days: number): Group[]` (`{ name, rows: { name, need, have, rest, unit, text, sub } }`), `shareText(groups, range)`.
- UI : départ (7 jours), durée (raccourcis 3/7/10/14, ±1), À acheter / À la maison, cases à cocher, partager.
- Tests : quantités crues, pièces, huile en ml, « à la maison » soustrait et masque, override du jour pris uniquement ce jour-là.

### Task 11 : Repas — menu ⋯, imprévu, favoris, varier
- `core/imprevu.ts` : `DISHES`, `applyImprevu(day, mi, items, rebalance, limit) → { day, lines, left }`, `rebalance`.
- `core/variants.ts` : `VPOOL`, `variants(meal, seed, excl) → { items, changes }[]` (3 max).
- `core/favs.ts` : `favName(items)`.
- UI : bouton ⋯ → feuille d'actions ; feuille imprévu (liste + catégories + recherche, saisie libre, kcal modifiables, rééquilibrer oui/non) ; favoris (enregistrer, remplacer, gérer dans Aliments) ; varier (3 propositions, autres idées, aujourd'hui/toujours).
- Tests : rééquilibrage (ordre, plancher 40 %, protéines intactes, excédent non compensable), variantes sans exclus, favori appliqué.

### Task 12 : Performance — compléments, course HYROX, bilan
- `core/supps.ts` : `MG` (mg/100 g), `mgDay`, `mgAvg`, `mgDose`, `activeSupps(s, date)`, `skipLines`.
- `core/race.ts` : `raceRole(date, race)`, `raceDay(day, role, limit) → { day, lines }`.
- `core/bilan.ts` : `analyse(entry, last, sessions) → Advice`, `applyAdvice(plan, advice)`.
- UI : carte Compléments repliable (« N à prendre »), Réglages › Mes compléments (activer, dose ±, fréquence, ajouter, supprimer) ; fiche Course (date sur 7 jours, heure ±15, supprimer) + bandeau sur les jours concernés ; bilan dans Semaine.
- Tests : doses magnésium (v7 ≈ 579 mg → pas de complément), oméga selon saumons, course samedi 11 h (jeu/ven/sam ≤ limite, glucides ≈ 330 g), J+1, bilan (4 règles).

### Task 13 : Base d'aliments
- `core/foodsdb.ts` : `allFoods(s)` (v7 + personnels), `guessFamily(k, p, l)`, `offToFood(product)`.
- `ui/Foods.tsx` (onglet Aliments) : recherche dans ma base, recherche Open Food Facts, scan (`@zxing/browser`), saisie libre (nom, kcal, P, L, G, état, famille corrigeable), favoris.
- Les aliments personnels sont utilisables partout (échange, ajout, courses, totaux).
- Tests : `guessFamily`, conversion OFF, aliment perso dans les totaux, e2e OFF hors ligne → message + saisie libre.
