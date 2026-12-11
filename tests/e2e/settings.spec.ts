import { expect, test, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const total = (page: Page) => page.getByTestId('total');

async function editSouper(page: Page, grams: string) {
  await page.getByRole('region', { name: 'Souper' }).getByRole('button', { name: /Pommes de terre/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Grammes').fill(grams);
  await sheet.getByRole('radio', { name: 'Tous les lundis' }).click();
  await sheet.getByRole('button', { name: 'OK' }).click();
}

test('exporter, revenir au v7, restaurer', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-12-14T19:00:00'));
  await page.goto('/');
  await editSouper(page, '100');
  const edited = await total(page).textContent();
  expect(edited).not.toContain('2 141');

  await page.getByRole('button', { name: 'Réglages' }).click();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter mon plan' }).click();
  const file = info.outputPath('backup.json');
  await (await dl).saveAs(file);
  expect((await dl).suggestedFilename()).toBe('mon-plan-2026-12-14.json');

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Revenir au plan v7' }).click();
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(total(page)).toContainText('2 141');

  await page.getByRole('button', { name: 'Réglages' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByLabel('Restaurer une sauvegarde').setInputFiles(file);
  await expect(page.getByRole('status')).toContainText('Sauvegarde restaurée');
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(total(page)).toHaveText(edited!);
});

test('fichier invalide : message, rien ne change', async ({ page }, info) => {
  await page.clock.setFixedTime(new Date('2026-12-14T19:00:00'));
  await page.goto('/');
  await editSouper(page, '100');
  const edited = await total(page).textContent();
  const bad = info.outputPath('bad.json');
  writeFileSync(bad, '{"foo":1}');
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByLabel('Restaurer une sauvegarde').setInputFiles(bad);
  await expect(page.getByRole('alert')).toHaveText('Ce fichier n’est pas une sauvegarde Mon plan.');
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(total(page)).toHaveText(edited!);
});
