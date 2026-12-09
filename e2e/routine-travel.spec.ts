import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('loads the fixed home week without gym or bench additions', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Cargar semana con pesas y bandas' }).click();
  await expect(page.locator('#view-today .ex .nm')).toHaveText(['Remo con banda', 'Band Pull-Apart', 'Press con banda', 'Flexiones']);
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toHaveCount(0);
  await page.reload();
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Abrir próxima sesión', exact: true }).click();
  await expect(page.locator('#view-today .ex')).toHaveCount(4);
});

test('a missed day rolls forward once and survives reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Cargar semana con pesas y bandas' }).click();
  await expect(page.locator('.program-title')).toBeVisible();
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

test('both new band exercises appear in the scheduled week and have full catalog galleries', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  const plan = page.locator('.nav button', { hasText: 'Plan' });
  await plan.click();
  await page.getByRole('button', { name: 'Cargar semana con pesas y bandas' }).click();
  await expect(page.locator('.program-title')).toBeVisible();

  const exercises = [
    ['2026-12-01', 'Hams bridge steps'],
    ['2026-12-04', 'Remo con banda'],
  ];
  for (const [date, name] of exercises) {
    await plan.click();
    await page.locator('.routine-session', { hasText: date }).click();
    await expect(page.locator('#view-today .ex .nm').getByText(name, { exact: true })).toBeVisible();
  }
  await page.locator('.nav button', { hasText: 'Biblioteca' }).click();
  for (const [, name] of exercises) {
    await page.locator('.search').fill(name);
    const card = page.locator('.libcard', { hasText: name });
    await expect(card).toHaveCount(1);
    await card.click();
    const shots = page.locator('.lib-gallery .shot img');
    await expect(shots).toHaveCount(3);
    await expect.poll(() => shots.evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(shots).toHaveCount(0);
  }
});

test('loading travel bands replaces an untouched Tuesday created by the automatic planner', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  const plan = page.locator('.nav button', { hasText: 'Plan' });
  const tuesday = page.locator('.routine-session', { hasText: '2026-12-01' });
  await plan.click();
  await page.getByRole('button', { name: 'Organizar próxima semana' }).click();
  await tuesday.click();
  await expect(page.getByText('Borrador automático.', { exact: true })).toBeVisible();

  await plan.click();
  await page.getByRole('button', { name: 'Cargar semana con pesas y bandas' }).click();
  await expect(page.locator('.program-title')).toBeVisible();
  await plan.click();
  await expect(page.getByText('Sesiones programadas', { exact: true })).toBeVisible();
  await tuesday.click();
  await expect(page.locator('#view-today .ex .nm').getByText('Hams bridge steps', { exact: true })).toBeVisible();
  await expect(page.locator('#view-today').getByText('Extensión de cuádriceps en máquina', { exact: true })).toHaveCount(0);
});

test('after loading the home routine Today stays on bands without a daily opening button', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Cargar semana con pesas y bandas', exact: true }).click();
  await expect(page.locator('#view-today .ex .nm')).toHaveText(['Remo con banda', 'Band Pull-Apart', 'Press con banda', 'Flexiones']);
  await page.reload();
  await expect(page.locator('#view-today').getByRole('button', { name: 'Abrir bloque con bandas' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toHaveCount(0);
});
