import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('hors ligne après la première visite', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-12-14T12:10:00'));
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // la page est maintenant contrôlée par le service worker
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('total')).toContainText('2 141');
});

test('manifeste installable', async ({ request }) => {
  const m = await (await request.get('/manifest.webmanifest')).json();
  expect(m.name).toBe('Mon plan');
  expect(m.display).toBe('standalone');
});
