# App « Mon plan » — design

*11/12/2026 · Pierre · statut : brouillon à valider*

## 1. Intention

Pierre suit un plan alimentaire calibré (v7, Excel `Plan_alimentaire_Pierre_v7.xlsx`) pour être sec, musclé et performant en CrossFit, sans dépasser ~2 450 kcal sur une journée. Aujourd'hui :
- **MyFitnessPal** : il faut tout encoder soi-même, et quand on change une donnée, les recalculs sont mal faits.
- **Excel** : peu pratique sur iPhone (aperçu, pas d'interaction).

Il veut une app iPhone **où son plan est déjà là**, qui s'ouvre en 2 secondes sur le repas du moment, et où **changer un aliment (ex. pommes de terre → pâtes) recalcule tout correctement, sans effort**.

Usage unique : Pierre, sur son iPhone. Pas de comptes, pas de partage.

## 2. Objectifs

1. **Voir ce que je dois manger** : jour courant à l'ouverture, repas avec grammes et kcal/P/L/G, totaux du jour.
2. **Échanger un aliment** : toucher un aliment → choisir un remplaçant → l'app propose le grammage **iso-calorique** (méthode des portions) → Pierre peut ajuster le grammage à la main.
3. **Portée de l'échange (option C)** : à chaque échange, choix « Aujourd'hui seulement » (par défaut) ou « Toujours » (modifie le plan de ce jour de la semaine). Le plan v7 d'origine reste récupérable.
4. **Modifier un grammage** directement, avec recalcul immédiat.
5. **Base d'aliments complète** : recherche par nom (CIQUAL + Open Food Facts) **et** scan de code-barres (Open Food Facts, produits Colruyt/Boni).
6. **Garde-fou 2 450 kcal** : si une journée hors cheat meal dépasse 2 450 kcal, total en orange + suggestion d'ajustement (ex. « −20 g de riz au souper »).
7. **Liste de courses automatique** : sur 1 ou 2 semaines, calculée depuis le plan (en tenant compte des échanges « Toujours »), rangée par rayon, à cocher.

## 3. Non-objectifs (volontairement exclus)

- Journal de ce qui a été réellement mangé, historique, graphiques.
- Suivi du poids / mensurations (reste dans Renpho + suivi séparé).
- Recettes, social, partage, coaching automatique, objectifs qui se recalculent seuls.
- Synchronisation Apple Santé, widgets (possibles seulement en natif, plus tard).

## 4. Anti-objectifs (échec même si « ça marche »)

- Devoir encoder son plan ou ses aliments habituels : le plan v7 doit être **pré-chargé**.
- Plus de 2 touches pour voir le repas en cours.
- Des totaux faux ou incohérents après un échange (le défaut reproché à MyFitnessPal).
- Perdre ses modifications (données effacées sans sauvegarde possible).
- Proposer des aliments qu'il n'aime pas en suggestion d'échange (voir §6).

## 5. Approches envisagées

| | Approche | Pour | Contre |
|---|---|---|---|
| **A ✅ choisie** | **Web app installable (PWA)** : ouverte dans Safari, « Ajouter à l'écran d'accueil » | 0 €, pas de Mac, plein écran, hors ligne, caméra OK pour le scan, mises à jour instantanées | Un peu moins fluide que natif, pas d'Apple Santé, données locales → besoin d'export/sauvegarde |
| B | App native SwiftUI | Meilleure sensation, Santé, widgets | Mac + Xcode + 99 €/an obligatoires (sinon l'app expire tous les 7 jours), recompiler à chaque changement |
| C | No-code (Glide/Softr + Google Sheets) | Rapide à monter | Logique d'échange, garde-fou et scan bricolés ; abonnement ; même « c'est mal fait » que MFP |

**Choix de Pierre : A.** La logique et les données restent réutilisables si un passage en natif (B) est envisagé plus tard.

## 6. Décisions prises

**Contenu du plan pré-chargé (v7)**
- 7 jours, types : Repos (lun, jeu, sam), Séance (mar WYS BODY 14 h, mer WOD 17 h, ven HYROX 17 h), Dimanche Team WOD 10 h + cheat meal.
- Repas (vocabulaire belge) : Déjeuner (7 h), 10 h, Dîner (midi), 16 h ou Pré-séance 15 h–15 h 30 / Après séance, Souper.
- Cheat meal du dimanche = bloc « budget » de 1 000 kcal, non détaillé, exclu du garde-fou.
- Valeurs de référence : moyenne ≈ 2 230 kcal, P ≈ 152 g ; repos ≈ 2 150, séance ≤ 2 450.
- Conventions de pesée : viandes et poissons **cuits**, riz/pâtes/céréales **crus**.

**Méthode d'échange (portions)**
- Protéine = 30 g de protéines ; Féculent = 100 kcal ; Légume = 100 g ; Matière grasse = 45 kcal.
- Une protéine « grasse » (saumon, œufs, bœuf haché 15 %…) retire 1 portion de matière grasse.
- Échange proposé **dans la même famille** (féculent ↔ féculent, etc.), grammage = nombre de portions conservé, arrondi à 5 g (10 g pour > 200 g).
- Exemple : PDT 250 g (≈ 185 kcal) → pâtes complètes crues ≈ 50 g.
- Échange hors famille autorisé via la recherche libre, alors sans calcul iso-portions (grammage saisi).

**Préférences intégrées (jamais suggérées)**
- Exclus des suggestions : whey, cannelle, brocoli, chou-fleur, truite, hareng, maquereau, sardines, patate douce.
- « Scampis » pour crevettes. Laitiers jamais seuls (toujours avec un fruit/céréale : à garder dans les notes de repas).

**Sources de données**
- CIQUAL (ANSES) pour les aliments bruts, embarqué dans l'app (hors ligne).
- Open Food Facts pour la recherche de produits de marque et le scan (nécessite le réseau).
- Aliments du plan v7 = valeurs déjà validées dans l'Excel, prioritaires.

**Visuel** : esthétique Apple (typo système, blanc, coins arrondis, un seul accent), lisible au magasin.

**Étape immédiate** : maquette cliquable en artefact uniquement (pas de code de l'app tant que la maquette n'est pas validée).

**Portée du document** : il décrit l'app complète (PWA). La maquette en est la première étape, avec les vraies données du plan v7, mais sans base CIQUAL complète, sans scan réel et sans stockage.

## 6 bis. Choix faits par Claude (à vérifier par Pierre)

1. **Ce qui est conservé lors d'un échange, par famille** :
   - Féculent, laitier, fruit, céréales : les kcal sont conservées.
   - Protéine : les protéines sont conservées (30 g par portion).
   - Légume : le poids est conservé.
   - Matière grasse : les kcal sont conservées.
   - Les kcal du jour peuvent donc bouger un peu, par exemple poulet → saumon. Le total affiché est toujours le vrai total, et le garde-fou couvre l'écart.
2. **Protéine grasse** : si l'échange fait entrer une protéine grasse, l'app retire automatiquement 1 portion de matière grasse du même repas (huile −5 g) et l'affiche clairement (« Huile ajustée : 10 → 5 g »). Ça vient de la règle de l'Excel.
3. **Familles** : les suggestions d'échange viennent de la table Équivalences de l'Excel (aliments déjà validés). Un aliment trouvé dans CIQUAL ou Open Food Facts est classé dans une famille d'après son macronutriment dominant, et Pierre peut corriger ce classement.
4. **Source du plan** : la feuille « Menu semaine » de la v7 (grammages fixes), chargée une seule fois. Ensuite, **c'est l'app qui fait foi**, avec un bouton « Revenir au plan v7 ». Il n'y a pas d'import Excel.
5. **Liste de courses** :
   - Elle affiche des quantités **à acheter** : poids crus (viande ×1,3, poisson ×1,25), arrondis au conditionnement courant, comme la liste Colruyt du 10/12.
   - Elle tient compte des échanges « Toujours » et ignore ceux « Aujourd'hui seulement ».
   - Un échange ne peut porter que sur aujourd'hui, pas sur une date future.
6. **Mardi** : c'est un jour de séance (WYS BODY 14 h). Il garde une base de jour de repos, plus une collation après la séance, soit ≈ 2 200 kcal. Le garde-fou reste à 2 450.

## 7. Laissé au constructeur

- Framework web, stockage local (IndexedDB…), bibliothèque de scan, hébergement gratuit.
- Format d'export/sauvegarde des modifications.
- Règle exacte de la suggestion d'ajustement du garde-fou (quel féculent réduire en priorité).
- Correspondance des rayons Colruyt pour la liste de courses.

## 8. Ajouts après la maquette v1 (11/12/2026, demandés par Pierre)

- **Échange libre** : en plus des équivalents, on peut prendre n'importe quel aliment de la base (même kcal si la famille change) ou **saisir soi-même** un aliment (nom, kcal, P, L, G pour 100 g). Il est enregistré dans « ma base », et sa famille est devinée d'après les macros mais reste corrigeable.
- **Ajouter un aliment** à un repas, **retirer** un aliment, avec le même choix « Aujourd'hui seulement » ou « Toujours ».
- **Courses paramétrables** : date de départ et nombre de jours (1 à 28, raccourcis 3/7/10/14). La liste suit le plan modifié et les changements du jour.
- Proposé par Claude pour aller plus loin :
  - **Séance déplacée** : prendre le menu d'un autre jour pour aujourd'hui.
  - **Onglet Semaine** : moyenne kcal (cheat meal compris), protéines par jour, jours au-dessus de la limite.
  - **Réglages** :
    - garde-fou réglable ;
    - seuil de protéines ;
    - liste des aliments jamais proposés ;
    - sauvegarde dans un fichier ;
    - retour au plan v7.
- Les non-objectifs restent inchangés : pas de journal de ce qui a été mangé, pas de suivi du poids.
- **Objectifs de macros** (ajout du 11/12) : réglables dans Réglages.
  - Garde-fou : 2 450 kcal au maximum.
  - Protéines : 140 g au minimum.
  - Lipides : entre 45 et 75 g.
  - Glucides : ≈ 240 g les jours de repos (lun, mar WYS, jeu, sam) et ≈ 300 g les jours de séance (mer WOD, ven HYROX), à ±10 %.
  - Le dimanche (cheat meal) n'est pas contrôlé.
  - Une valeur hors objectif passe en orange sur la journée et dans Semaine.
- **Séance du jour modifiable** (ajout du 11/12) : en haut du jour, on touche la ligne de séance pour choisir :
  - Repos ou Séance ;
  - le type : WOD, HYROX, WYS BODY, Team WOD, Course ou Autre ;
  - l'heure, par pas de 15 min ;
  - pour aujourd'hui seulement ou pour tous les mêmes jours de la semaine.

  Effets :
  - Les heures des collations pré-séance (2 h avant) et après séance (1 h 15 après) suivent l'heure choisie.
  - L'objectif de glucides suit le type de séance : WOD, HYROX, Team WOD et Course comptent comme « séance » ; WYS BODY comme « repos ».
  - « Prendre aussi le menu d'un autre jour » est accessible depuis cette fenêtre.
- **Cru / cuit** (ajout du 11/12) : chaque aliment indique l'état dans lequel il est pesé, c'est-à-dire l'état auquel ses valeurs correspondent :
  - viandes et poissons **cuits**, avec l'équivalent cru affiché (×1,3, poisson ×1,25) ;
  - riz, pâtes, quinoa, semoule et boulgour **crus**, avec l'équivalent cuit affiché (riz ×2,5, pâtes ×2,2, quinoa ×2,7, semoule ×2,3) ;
  - légumineuses **égouttées** ;
  - muesli et avoine en **poids sec** ;
  - pommes de terre et légumes « cru ou cuit », car la valeur est quasi identique.

  Un aliment saisi à la main porte aussi un état : cru, cuit ou tel quel.
- **Vérification des calories (11/12)** :
  - Les totaux de l'app correspondent à l'Excel v7 à ±1 kcal sur les 7 jours.
  - Le kcal de chaque aliment est cohérent avec ses macros (4/4/9), à moins de 12 % près. Les seules exceptions sont les légumes peu caloriques, à cause des fibres, ce qui ne pose pas de problème.
  - Valeurs à confirmer sur l'étiquette : Skyr Yoplait (54 kcal), muesli Everyday (353 kcal), fruits des bois Boni (36 kcal).

### Ajouts — imprévu, favoris, partage, bilan (choix « 1,4,5,6 »)

- **Repas imprévu** : sur chaque repas, « Imprévu » remplace le repas par un ou plusieurs éléments combinables (plat + boisson + dessert). Deux façons : choisir dans une liste d'environ 40 plats belges courants avec recherche et catégories (Resto, Snack, Boisson, Apéro, Dessert ; estimations), ou saisir soi-même un nom et des kcal au kcal près. Les kcal de chaque élément restent modifiables librement. Option « Rééquilibrer ma journée » : on baisse d'abord l'huile (jusqu'à 5 g), puis les féculents (jusqu'à 40 % de la portion), en partant du souper vers les repas **suivants** uniquement (ou précédents si l'imprévu est le dernier repas). Les protéines ne bougent jamais. Si l'excédent ne peut pas être compensé, l'app l'affiche. Jour imprévu : macros non vérifiées (« macros inconnues »).
- **Repas favoris** : étoile sur un repas pour l'enregistrer ; « Favoris » remplace le contenu d'un repas par un favori (aujourd'hui ou toujours). Gestion dans l'onglet Aliments.
- **Partager la liste de courses** : envoie ce qu'il reste à acheter (non coché) via le partage iOS (Messages, Notes, WhatsApp) ; à défaut, copie dans le presse-papier.
- **Bilan toutes les 2 semaines** (onglet Semaine) : poids moyen, tour de taille, performances (en hausse / stables / en baisse). Règles dans l'ordre : perf en baisse → +1 portion de féculents les jours de séance ; taille ≥ +0,5 cm → −1 portion les jours de repos ; poids ≤ −1 kg → +1 portion les jours de repos ; sinon on garde le plan. Une portion = ±100 kcal sur le plus gros féculent du jour, appliquée « toujours ». Note : ceci remplace le non-objectif initial « pas de suivi du poids », à la demande de Pierre.

### Ajouts — compléments, course HYROX, varier, stock maison

- **Compléments** (pas de gestion de stock, à la demande de Pierre) : carte repliable « Compléments » en haut de la journée, simple rappel sans case à cocher (« 2 à prendre »). Indispensables : créatine 5 g tous les jours, vitamine D3 1 000 UI d'octobre à avril. Selon le menu : oméga-3 2 gélules si moins de 2 saumons dans la semaine ; magnésium (bisglycinate) si le menu apporte moins de 400 mg/jour en moyenne sur la semaine, dose = l'écart arrondi à 50 mg, entre 100 et 250 mg. Jour de course : électrolytes (≈ 500 mg de sodium). Optionnel : caféine 150 mg 1 h avant la séance (désactivée). Réglages > Mes compléments : activer, dose (− / +), fréquence, ajouter ou supprimer. Teneurs en magnésium : valeurs moyennes des tables (type CIQUAL/USDA) pour chaque aliment de la base ; le plan v7 apporte ≈ 560–700 mg/jour.
- **Course HYROX** : date (7 prochains jours) et heure de départ, depuis Réglages ou la fiche séance. J-2 et J-1 : céréales blanches, légumineuses → riz, légumes réduits à 150 g, féculents ajoutés jusqu'à la limite (glucides visés ≈ séance + 10 %). Jour J : mêmes règles, dernier repas 3 h avant, banane 45 min avant. J+1 : +1 portion de féculent. La limite de kcal est toujours respectée ; les aliments touchés portent « Adapté pour la course ».
- **Varier** : sur chaque repas, 3 propositions (protéine à protéines égales, féculent à kcal égales, légume à poids égal, fruits et laitiers à kcal égales), en respectant les exclusions ; « Autres idées » ; aujourd'hui ou toujours.
- **À la maison** : dans Courses, mode « J'ai déjà à la maison » pour noter les quantités (g, ml ou pièces) ; « À acheter » ne garde que le reste et l'indique (« 22 bananes − 20 à la maison ») ; le partage suit.

## Finitions — menu ⋯, mode sombre, contrôle visuel

- **Menu ⋯ sur chaque repas** : un seul bouton « ⋯ » à côté de « + Ajouter un aliment » ouvre une feuille d'actions (Varier ce repas, Repas imprévu, Enregistrer en favori / déjà en favori, Remplacer par un favori, Annuler). Il remplace l'ancienne grille de 4 boutons.
- **Mode sombre** : Réglages › Apparence (Auto / Clair / Sombre). Auto suit le réglage de l'iPhone. Toutes les couleurs passent par des variables de thème, y compris les feuilles modales.
- **Contrôle visuel de tous les écrans (clair et sombre)** — corrigé : feuilles transparentes en sombre, écrans Courses et Aliments décalés (balise en trop), en-tête de l'imprévu coupé, boutons et champs qui débordaient, feuilles longues désormais défilables.
- **Libellé de séance** : « HYROX » (et non « Aerox ») partout, y compris dans l'Excel v7 et le PDF iPhone.
