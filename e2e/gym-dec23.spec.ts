import { expect, test, type Page } from '@playwright/test';
import { CATALOG } from '../src/data/exercises';
import { createDefaultPlan, emptyTrainingProfile } from '../src/db/schema';
import { applyPublishedRoutine } from '../src/logic/publishedRoutine';
import { createSession } from '../src/logic/session';

test.use({ timezoneId: 'America/Argentina/Buenos_Aires', hasTouch: true, isMobile: true });

const mondayIds = ['bench_leg_extension', 'incline_bench_press', 'lateral_raise_db', 'straight_bar_pressdown'];
const tuesdayIds = ['lat_pulldown_chest', 'incline_db_curl', 'bumper_dead_bug'];
const monday = { ...createSession('2026-12-21'), groups: ['pecho', 'pierna', 'hombro', 'tricep'] as const,
  selectedExercises: mondayIds, completed: Object.fromEntries(mondayIds.map(id => [id, true])) };
const tuesday = { ...createSession('2026-12-22'), groups: ['espalda', 'bicep', 'core'] as const,
  selectedExercises: tuesdayIds, completed: Object.fromEntries(tuesdayIds.map(id => [id, true])) };

async function readSessions(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('kinex');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const sessions = await new Promise<Array<{ date: string; selectedExercises?: string[]; completed: Record<string, boolean> }>>((resolve, reject) => {
      const request = db.transaction('sessions').objectStore('sessions').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return sessions;
  });
}

test('Wednesday preview and next-day reopening contain legs and keep all Monday exercises out', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-22T12:00:00-03:00') });
  await page.goto('/');
  await expect(page.locator('.logo')).toBeVisible();
  const data = applyPublishedRoutine({ sessions: {}, custom: {}, plan: createDefaultPlan(), profile: emptyTrainingProfile() }, '2026-12-21');
  await page.evaluate(async ({ plan, sessions }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('kinex');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['sessions', 'kv'], 'readwrite');
      tx.objectStore('sessions').clear();
      for (const session of sessions) tx.objectStore('sessions').put(session);
      tx.objectStore('kv').put({ key: 'plan', value: plan });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, { plan: data.plan, sessions: [monday, tuesday, data.sessions['2026-12-23']] });
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-22');
  await page.getByLabel('Buscar día').fill('2026-12-23');
  await expect(page.locator('.dayhead .gtag').filter({ hasText: 'Piernas' })).toBeVisible();
  const names = page.locator('#view-today .ex .nm');
  await expect(names.first()).toBeVisible();
  const preview = await names.allTextContents();
  expect(preview.filter(name => Object.values(CATALOG).find(exercise => exercise.name === name)?.group === 'pierna').length).toBeGreaterThanOrEqual(4);
  for (const id of [...mondayIds, ...tuesdayIds]) expect(preview).not.toContain(CATALOG[id].name);
  await page.clock.setSystemTime(new Date('2026-12-23T12:00:00-03:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-23');
  await expect(names).toHaveText(preview);
  const stored = await readSessions(page);
  expect(stored.find(session => session.date === monday.date)?.completed).toEqual(monday.completed);
  expect(stored.find(session => session.date === tuesday.date)?.completed).toEqual(tuesday.completed);
  await page.getByLabel('Buscar día').fill(monday.date);
  await expect(page.locator('#view-today .ex .chk[aria-pressed=true]')).toHaveCount(mondayIds.length);
});

test('first Wednesday opening upgrades the old pending gym block to legs without changing Monday activity', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00-03:00') });
  await page.goto('/');
  await expect(page.locator('.logo')).toBeVisible();
  const old = applyPublishedRoutine({ sessions: {}, custom: {}, plan: createDefaultPlan(), profile: emptyTrainingProfile() }, '2026-12-17');
  const recorded = { ...old.sessions['2026-12-18'], date: '2026-12-21', completed: monday.completed };
  const pending = { ...old.sessions['2026-12-19'], date: '2026-12-22' };
  await page.evaluate(async ({ plan, sessions }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('kinex');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['sessions', 'kv'], 'readwrite');
      tx.objectStore('sessions').clear();
      for (const session of sessions) tx.objectStore('sessions').put(session);
      tx.objectStore('kv').put({ key: 'plan', value: plan });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, { plan: old.plan, sessions: [recorded, pending] });
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-23');
  await expect(page.locator('.dayhead .gtag').filter({ hasText: 'Piernas' })).toBeVisible();
  const names = page.locator('#view-today .ex .nm');
  await expect(names.first()).toBeVisible();
  const proposed = await names.allTextContents();
  expect(proposed.filter(name => Object.values(CATALOG).find(exercise => exercise.name === name)?.group === 'pierna').length).toBeGreaterThanOrEqual(4);
  for (const id of mondayIds) expect(proposed).not.toContain(CATALOG[id].name);
  expect((await readSessions(page)).find(session => session.date === recorded.date)).toEqual(recorded);
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-23');
  await expect(names).toHaveText(proposed);
  expect((await readSessions(page)).find(session => session.date === recorded.date)).toEqual(recorded);
});

test('the three corrected galleries load photographic phases and retain their detail after closing the zoom', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00-03:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Biblioteca' }).tap();
  for (const id of ['cable_pallof', 'cable_face_pull', 'lying_leg_raise']) {
    const name = CATALOG[id].name;
    await page.locator('.search').fill(name);
    await page.locator('.libcard').filter({ has: page.getByText(name, { exact: true }) }).tap();
    await expect(page.locator('.lib-gallery .phase-lab-inline')).toHaveText(['Inicio', 'Medio', 'Final']);
    const sources = new Set<string>();
    for (const label of ['Inicio', 'Medio', 'Final']) {
      const button = page.getByRole('button', { name: `Ampliar ${name} · ${label}`, exact: true });
      await expect(button.locator('img')).toHaveAttribute('src', /\/assets\/exercises\/[^/]+-v376\/[^/]+\.webp$/);
      sources.add((await button.locator('img').getAttribute('src'))!);
      await button.tap();
      const zoom = page.getByRole('dialog', { name: `${name} · ${label} ampliada`, exact: true });
      await expect(zoom).toBeVisible();
      await expect.poll(() => zoom.locator('.zoom-photo').evaluate((photo: HTMLImageElement) => photo.complete && photo.naturalWidth > 0)).toBe(true);
      await expect(zoom.locator('p')).not.toHaveText('');
      await zoom.getByRole('button', { name: 'Cerrar foto', exact: true }).tap();
      await expect(zoom).not.toBeVisible();
      await expect(page.locator('.lib-gallery')).toBeVisible();
    }
    expect(sources.size).toBe(3);
    await page.getByRole('button', { name: 'Cerrar ventana', exact: true }).tap();
  }
});
