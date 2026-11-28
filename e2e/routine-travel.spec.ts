import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('loads the travel week and adds the optional gym exercise once', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Cargar semana con bandas' }).click();

  const today = page.locator('#view-today');
  const row = today.getByText('Remo con banda', { exact: true });
  const gym = today.getByRole('button', { name: /Tengo gimnasio/ });
  const added = today.getByText('Remo con mancuernas y pecho apoyado', { exact: true });
  await expect(row).toBeVisible();
  await expect(added).toHaveCount(0);
  await gym.click();
  await expect(row).toBeVisible();
  await expect(added).toHaveCount(1);
  await expect(gym).toHaveCount(0);

  await page.reload();
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Abrir próxima sesión de viaje' }).click();
  await expect(row).toBeVisible();
  await expect(added).toHaveCount(1);
});

test('a missed day rolls forward once and survives reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Cargar semana con bandas' }).click();
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toBeVisible();
  await page.clock.setSystemTime(new Date('2026-12-01T12:00:00'));
  await page.reload();

  const row = page.locator('#view-today').getByText('Remo con banda', { exact: true });
  await expect(row).toBeVisible();
  await page.reload();
  await expect(row).toBeVisible();

  const travelDates = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('kinex');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const sessions = await new Promise<{ date: string; programTitle?: string }[]>((resolve, reject) => {
        const request = db.transaction('sessions').objectStore('sessions').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return sessions.filter(session => session.programTitle?.startsWith('Viaje · Semana con bandas')).map(session => session.date);
    } finally {
      db.close();
    }
  });
  expect(travelDates).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-06']);
});
