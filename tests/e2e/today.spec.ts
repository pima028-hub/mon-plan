import { expect, test, type Page } from '@playwright/test';

const at = async (page: Page, iso: string) => {
  await page.clock.setFixedTime(new Date(iso));
  await page.goto('/');
};
const total = (page: Page) => page.getByTestId('total');
const meal = (page: Page, name: string) => page.getByRole('region', { name });

test('lundi 12 h 10 : Lundi, Dîner ouvert, total de l’Excel', async ({ page }) => {
  await at(page, '2026-12-14T12:10:00');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lundi');
  await expect(total(page)).toContainText('2 141');
  await expect(meal(page, 'Dîner (midi)').getByRole('button', { name: /^Dîner \(midi\)/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(meal(page, 'Souper').getByRole('button', { name: /^Souper/ })).toHaveAttribute('aria-expanded', 'false');
});

test('échange PDT → pâtes complètes, toujours : persiste après rechargement', async ({ page }) => {
  await at(page, '2026-12-14T19:00:00');
  const souper = meal(page, 'Souper');
  await souper.getByRole('button', { name: /Pommes de terre/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: /^Pâtes complètes/ }).click();
  await sheet.getByRole('radio', { name: 'Tous les lundis' }).click();
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(souper.getByRole('button', { name: /Pâtes complètes/ })).toBeVisible();
  const after = await total(page).textContent();
  expect(after).not.toContain('2 141');
  await page.reload();
  await expect(meal(page, 'Souper').getByRole('button', { name: /Pâtes complètes/ })).toBeVisible();
  await expect(total(page)).toHaveText(after!);
});

test('aujourd’hui seulement : le lendemain n’est pas touché, même app restée ouverte', async ({ page }) => {
  await at(page, '2026-12-14T19:00:00');
  await meal(page, 'Souper').getByRole('button', { name: /Pommes de terre/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Grammes').fill('100');
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(meal(page, 'Souper').getByRole('button', { name: /Pommes de terre/ })).toContainText('100 g');
  // Lundi suivant, app revenue au premier plan
  await page.clock.setFixedTime(new Date('2026-12-21T19:00:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(total(page)).toContainText('2 141');
});

test('mercredi : dépassement, suggestion appliquée, retour sous la limite', async ({ page }) => {
  await at(page, '2026-12-16T20:00:00');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mercredi');
  const souper = meal(page, 'Souper (après séance)');
  await souper.getByRole('button', { name: /Pommes de terre/ }).click();
  const sheet = page.getByRole('dialog');
  const g = Number((await sheet.getByLabel('Grammes').inputValue()).replace(/\D/g, ''));
  await sheet.getByLabel('Grammes').fill(String(g + 150));
  await sheet.getByRole('button', { name: 'OK' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Suggestion');
  await alert.getByRole('button', { name: 'Appliquer' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  const k = Number((await total(page).textContent())!.replace(/\D/g, ''));
  expect(k).toBeLessThanOrEqual(2450);
});

test('ajouter puis retirer un aliment', async ({ page }) => {
  await at(page, '2026-12-14T09:45:00');
  const m = meal(page, '10 h');
  await m.getByRole('button', { name: '+ Ajouter un aliment' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Rechercher un aliment').fill('banane');
  await sheet.getByRole('button', { name: /^Banane/ }).click();
  await sheet.getByRole('button', { name: 'OK' }).click();
  await expect(m.getByRole('button', { name: /Banane/ })).toBeVisible();
  await m.getByRole('button', { name: /Banane/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Retirer Banane' }).click();
  await expect(m.getByRole('button', { name: /Banane/ })).toHaveCount(0);
  await expect(total(page)).toContainText('2 141');
});

test('exclusions : jamais proposées dans l’ajout', async ({ page }) => {
  await at(page, '2026-12-14T09:45:00');
  await meal(page, '10 h').getByRole('button', { name: '+ Ajouter un aliment' }).click();
  await page.getByRole('dialog').getByLabel('Rechercher un aliment').fill('truite');
  await expect(page.getByRole('dialog').locator('.opt')).toHaveCount(0);
});

test('aujourd’hui puis toujours : le changement du jour ne devient pas définitif', async ({ page }) => {
  await at(page, '2026-12-14T19:00:00');
  const souper = meal(page, 'Souper');
  await souper.getByRole('button', { name: /Pommes de terre/ }).click();
  await page.getByRole('dialog').getByLabel('Grammes').fill('100');
  await page.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await souper.getByRole('button', { name: /Haricots verts/ }).click();
  await page.getByRole('dialog').getByLabel('Grammes').fill('200');
  await page.getByRole('dialog').getByRole('radio', { name: 'Tous les lundis' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await expect(souper.getByRole('button', { name: /Pommes de terre/ })).toContainText('100 g');
  await expect(souper.getByRole('button', { name: /Haricots verts/ })).toContainText('200 g');
  await page.clock.setFixedTime(new Date('2026-12-21T19:00:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(meal(page, 'Souper').getByRole('button', { name: /Pommes de terre/ })).toContainText('250 g');
  await expect(meal(page, 'Souper').getByRole('button', { name: /Haricots verts/ })).toContainText('200 g');
});

test('un changement du jour ne réapparaît pas en revoyant ce jour plus tard dans la semaine', async ({ page }) => {
  await at(page, '2026-12-14T19:00:00');
  await meal(page, 'Souper').getByRole('button', { name: /Pommes de terre/ }).click();
  await page.getByRole('dialog').getByLabel('Grammes').fill('100');
  await page.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await page.clock.setFixedTime(new Date('2026-12-16T19:00:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.getByRole('button', { name: 'Lundi' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lundi');
  await expect(total(page)).toContainText('2 141');
});
