import { expect, test, type Page } from '@playwright/test';

const at = async (page: Page, iso: string) => {
  await page.clock.setFixedTime(new Date(iso));
  await page.goto('/');
};
const total = (page: Page) => page.getByTestId('total');
const meal = (page: Page, name: string) => page.getByRole('region', { name });
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Onglets' }).getByRole('button', { name, exact: true });

test('séance : repos aujourd’hui seulement, mercredi suivant inchangé', async ({ page }) => {
  await at(page, '2026-12-16T09:00:00'); // mercredi
  const btn = page.getByRole('button', { name: 'Modifier la séance du jour' });
  const before = await btn.textContent();
  await btn.click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('radio', { name: 'Repos' }).click();
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(btn).toContainText(/repos/i);
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Modifier la séance du jour' })).toHaveText(before!);
});

test('imprévu au souper : carte imprévu, total change, annulation', async ({ page }) => {
  await at(page, '2026-12-14T19:00:00');
  const souper = meal(page, 'Souper');
  const before = await total(page).textContent();
  await souper.getByRole('button', { name: /Plus d'actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Repas imprévu' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: /^Steak frites sauce/ }).click();
  await sheet.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.getByRole('region', { name: /Souper/ }).getByText('Steak frites sauce')).toBeVisible();
  await expect(total(page)).not.toHaveText(before!);
  await page.getByRole('button', { name: 'Annuler l’imprévu' }).or(page.getByRole('button', { name: "Annuler l'imprévu" })).click();
  await expect(total(page)).toHaveText(before!);
});

test('favori : enregistrer puis retrouver dans Aliments', async ({ page }) => {
  await at(page, '2026-12-14T12:10:00');
  await meal(page, 'Dîner (midi)').getByRole('button', { name: /Plus d'actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: '☆ Enregistrer en favori' }).click();
  await meal(page, 'Dîner (midi)').getByRole('button', { name: /Plus d'actions/ }).click();
  await expect(page.getByRole('dialog').getByText('★ Déjà dans tes favoris')).toBeVisible();
  await page.keyboard.press('Escape');
  await tab(page, 'Aliments').click();
  await expect(page.getByRole('button', { name: /Supprimer le favori/ })).toHaveCount(1);
});

test('semaine : moyenne affichée, un jour ouvre le plan de ce jour', async ({ page }) => {
  await at(page, '2026-12-14T12:10:00');
  await tab(page, 'Semaine').click();
  await expect(page.getByTestId('avg')).toHaveText(/\d/);
  await page.getByRole('button', { name: /^Jeudi/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jeudi');
});

test('bilan : premier relevé = référence', async ({ page }) => {
  await at(page, '2026-12-14T12:10:00');
  await tab(page, 'Semaine').click();
  await page.getByLabel('Poids en kg').fill('82,4');
  await page.getByRole('button', { name: 'Analyser' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Premier relevé' })).toBeVisible();
});

test('courses : la quantité à la maison retire l’article de la liste', async ({ page }) => {
  await at(page, '2026-12-14T08:00:00');
  await tab(page, 'Courses').click();
  const row = page.getByRole('button', { name: /^Banane/ });
  await expect(row).toBeVisible();
  await row.click();
  await expect(row).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('radio', { name: 'À la maison' }).click();
  await page.getByLabel('Banane à la maison').fill('100');
  await page.getByLabel('Banane à la maison').blur();
  await page.getByRole('radio', { name: 'À acheter' }).click();
  await expect(page.getByRole('button', { name: /^Banane/ })).toHaveCount(0);
  await expect(page.getByText(/déjà à la maison en quantité suffisante/)).toBeVisible();
});

test('aliments hors ligne : message clair, puis saisie à la main', async ({ page }) => {
  await page.route('**/world.openfoodfacts.org/**', (r) => r.abort());
  await at(page, '2026-12-14T12:10:00');
  await tab(page, 'Aliments').click();
  await page.getByLabel('Chercher un aliment').fill('Skyr citron');
  await page.getByRole('radio', { name: 'Open Food Facts' }).click();
  await page.getByRole('button', { name: 'Chercher en ligne' }).click();
  await expect(page.getByRole('alert')).toContainText('Pas de connexion');
  await page.getByRole('button', { name: '+ Ajouter à la main' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('kcal').fill('70');
  await sheet.getByLabel('Protéines (g)').fill('10');
  await sheet.getByLabel('Lipides (g)').fill('0,2');
  await sheet.getByLabel('Glucides (g)').fill('6');
  await sheet.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByText('Skyr citron', { exact: true })).toBeVisible();
  await page.reload();
  await tab(page, 'Aliments').click();
  await page.getByLabel('Chercher un aliment').fill('Skyr citron');
  await expect(page.getByText('Skyr citron', { exact: true })).toBeVisible();
});

test('réglages : la limite change le garde-fou', async ({ page }) => {
  await at(page, '2026-12-14T12:10:00');
  await page.getByRole('button', { name: 'Réglages' }).click();
  for (let k = 0; k < 7; k++) await page.getByRole('button', { name: 'Limite par jour moins' }).click();
  await expect(page.getByText('2 100 kcal')).toBeVisible();
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByRole('alert')).toContainText('Au-dessus de 2 100 kcal');
});

test('course HYROX demain : bannière et repas adaptés', async ({ page }) => {
  await at(page, '2026-12-14T09:00:00');
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('button', { name: /^Course HYROX/ }).click();
  await page.getByLabel('Date de la course').fill('2026-12-15');
  await page.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByRole('region', { name: 'Course HYROX' })).toContainText('Course HYROX demain');
});

test('relecture : jour de course, la séance ouvre la course et le plan de la semaine ne change pas', async ({ page }) => {
  await at(page, '2026-12-14T09:00:00');
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('button', { name: /^Course HYROX/ }).click();
  await page.getByLabel('Date de la course').fill('2026-12-17');
  await page.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await page.getByRole('button', { name: 'OK' }).click();
  await page.getByRole('button', { name: 'Jeudi' }).click();
  await page.getByRole('button', { name: 'Modifier la séance du jour' }).click();
  await expect(page.getByRole('dialog', { name: 'Course HYROX' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Mercredi' }).click(); // J-1 : seule la date est proposée
  const card = page.locator('section.meal').first();
  await card.locator('button.item').first().click();
  await expect(page.getByRole('dialog').getByRole('radio')).toHaveCount(1);
  await expect(page.getByRole('dialog').getByRole('radio')).toHaveText('Le 16/12 seulement');
});
