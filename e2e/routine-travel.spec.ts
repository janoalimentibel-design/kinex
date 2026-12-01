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

test('both new band exercises appear in the scheduled week and have full catalog galleries', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  const plan = page.locator('.nav button', { hasText: 'Plan' });
  await plan.click();
  await page.getByRole('button', { name: 'Cargar semana con bandas' }).click();
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toBeVisible();

  const exercises = [
    ['2026-12-01', 'Curl de isquios sentado con banda'],
    ['2026-12-04', 'Pullover acostado con banda'],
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
  await page.getByRole('button', { name: 'Cargar semana con bandas' }).click();
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toBeVisible();
  await plan.click();
  await expect(page.getByText('Sesiones de viaje cargadas', { exact: true })).toBeVisible();
  await tuesday.click();
  await expect(page.locator('#view-today .ex .nm').getByText('Curl de isquios sentado con banda', { exact: true })).toBeVisible();
  await expect(page.locator('#view-today').getByText('Extensión de cuádriceps en máquina', { exact: true })).toHaveCount(0);
});

test('Today opens the Monday bands block and switches to a kettlebell only on demand', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T12:00:00') });
  await page.goto('/');
  const today = page.locator('#view-today');
  await today.getByRole('button', { name: 'Abrir bloque con bandas' }).click();
  await expect(today.getByText('Viaje con bandas · Espalda y pecho', { exact: true })).toBeVisible();
  const band = today.getByText('Remo con banda', { exact: true });
  const kettlebell = today.getByText('Remo con pesa rusa a una mano y apoyo', { exact: true });
  const dumbbell = today.getByText('Remo con mancuernas y pecho apoyado', { exact: true });
  await expect(band).toBeVisible();
  await expect(kettlebell).toHaveCount(0);
  await expect(dumbbell).toHaveCount(0);
  await expect(today.locator('.gn')).toHaveText(['Espalda', 'Pecho']);

  await today.getByRole('button', { name: /Cambiar a pesa rusa/ }).click();
  await expect(kettlebell).toBeVisible();
  await expect(band).toHaveCount(0);
  await page.reload();
  await expect(kettlebell).toBeVisible();
  await today.getByRole('button', { name: 'Volver al ejercicio base' }).click();
  await expect(band).toBeVisible();
  await expect(kettlebell).toHaveCount(0);
});
