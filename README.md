# Mon plan

App iPhone (web app installable) pour suivre le plan alimentaire v7 de Pierre : repas du moment, échanges iso-portions, garde-fou 2 450 kcal, sauvegarde en fichier, hors ligne.

- Conception : `docs/2026-12-11-app-plan-alimentaire-design.md`
- Plan du jalon 1 : `docs/superpowers/plans/2026-12-11-mon-plan-jalon1-socle.md`

```bash
npm install
npm test          # tests du cœur (Vitest)
npm run e2e       # tests dans un navigateur au format iPhone (Playwright)
npm run build     # dossier dist/ (Cloudflare Pages)
```
