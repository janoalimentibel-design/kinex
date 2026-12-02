import { expect, test, type Page } from '@playwright/test';
import { createDefaultPlan, type Session } from '../src/db/schema';
import { createSession } from '../src/logic/session';

test.use({ serviceWorkers: 'block' });
const make = (date: string, title: string, ids: string[], groups: ReturnType<typeof createSession>['groups']) => ({
  ...createSession(date), mode: 'mix' as const, format: 'ext' as const, groups, selectedExercises: ids,
  programTitle: `Viaje · Semana con bandas · ${title}`,
});
const fixture = (): Session[] => [
  { ...make('2026-12-01', 'Piernas y core', ['kettlebell_sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'dead_bug'], ['pierna', 'core']), completed: { kettlebell_sit_to_stand: true, glute_bridge: true } },
  make('2026-12-03', 'Pecho, hombros y tríceps', ['band_press', 'band_sh_press', 'incline_pushup', 'lat_raise_band', 'pressdown_band'], ['pecho', 'hombro']),
  make('2026-12-04', 'Espalda y bíceps', ['supine_row_band', 'hammer_band', 'face_pull', 'supine_band_pullover', 'alt_curl_band'], ['espalda', 'bicep']),
  make('2026-12-06', 'Piernas y estabilidad', ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'pallof', 'flutter_kicks'], ['pierna', 'core']),
];

async function seed(page: Page, draft = false, chestHistory = false, installed: boolean | 'r8' = false) {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00') });
  await page.goto('/');
  await expect(page.locator('.version')).toHaveText('v3.71');
  const sessions = fixture();
  if (chestHistory) sessions.unshift({ ...createSession('2026-11-30'), groups: ['espalda', 'pecho'],
    selectedExercises: ['band_row', 'band_press', 'pushup'],
    completed: { band_row: true, band_press: true, pushup: true } });
  if (installed) for (const session of sessions) session.date = ({
    '2026-12-03': '2026-12-02', '2026-12-04': '2026-12-03', '2026-12-06': '2026-12-04',
  } as Record<string, string>)[session.date] ?? session.date;
  if (installed === 'r8') {
    const chest = sessions.find(s => s.programTitle?.endsWith('Pecho, hombros y tríceps'))!;
    const back = sessions.find(s => s.programTitle?.endsWith('Espalda y bíceps'))!;
    const chestDate = chest.date; chest.date = back.date; back.date = chestDate;
  }
  if (draft) sessions.push({ ...make('2026-12-02', 'Unused gym draft', ['incline_reverse_fly'], ['hombro']),
    programTitle: 'Próxima semana · Hombro', selectedExercises: undefined as unknown as string[], programmed: ['incline_reverse_fly'] } as typeof sessions[number]);
  await page.evaluate(async ({ sessions, plan }) => {
    const db = await new Promise<IDBDatabase>(resolve => { const r = indexedDB.open('kinex'); r.onsuccess = () => resolve(r.result); });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['sessions', 'kv'], 'readwrite');
      tx.objectStore('sessions').clear();
      for (const s of sessions) tx.objectStore('sessions').put(s);
      tx.objectStore('kv').put({ key: 'plan', value: plan });
      tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, { sessions, plan: { ...createDefaultPlan(), routineRevision: installed === 'r8' ? '2026-11-30-bandas-r8' : installed ? '2026-11-30-bandas-r7' : '2026-11-30-bandas-r5' } });
  await page.reload();
  return sessions;
}

for (const draft of [false, true]) test(`Wednesday automatically opens home exercises, not Thursday or a bench workout (stored gym draft=${draft})`, async ({ page }, info) => {
  await seed(page, draft);
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-02');
  await expect(page.locator('#view-today .ex .nm')).toHaveText(['Press con banda', 'Flexiones', 'Press de hombro con banda', 'Elevación lateral con banda', 'Press cerrado con banda']);
  await expect(page.getByRole('button', { name: 'Abrir bloque con bandas' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toHaveCount(0);
  await expect(page.locator('#view-today').getByText('Apertura inversa con pecho apoyado', { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-02');
  await expect(page.locator('#view-today .ex')).toHaveCount(5);
  await page.screenshot({ path: info.outputPath('wednesday-home.png'), fullPage: true });
});

test('returning to the app on Thursday opens the next home block without another button', async ({ page }) => {
  await seed(page);
  const checks = page.locator('#view-today .ex .chk');
  for (let i = 0; i < 5; i++) await checks.nth(i).click();
  await page.clock.setSystemTime(new Date('2026-12-03T12:00:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-03');
  await expect(page.locator('#view-today .ex .nm').getByText('Remo con banda', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Abrir bloque con bandas' })).toHaveCount(0);
  await expect(page.locator('#view-today .ex')).toHaveCount(4);
  await page.reload();
  await expect(page.locator('#view-today .ex .nm').getByText('Remo con banda', { exact: true })).toBeVisible();
});

for (const installed of [false, true, 'r8'] as const) test(`Monday performed chest and back leave shoulders and biceps on Wednesday (already installed=${installed})`, async ({ page }, info) => {
  const original = await seed(page, false, true, installed);
  const expected = ['Press de hombro con banda', 'Elevación lateral con banda', 'Curl martillo con banda', 'Curl alterno con banda'];
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-02');
  await expect(page.locator('#view-today .ex .nm')).toHaveText(expected);
  await expect(page.locator('.program-title')).toContainText('Hombros y bíceps');
  await expect(page.getByRole('button', { name: 'Abrir bloque con bandas' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#view-today .ex .nm')).toHaveText(expected);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#view-today .ex .nm')).toHaveText(expected);
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const r = indexedDB.open('kinex'); r.onsuccess = () => resolve(r.result); });
    const sessions = await new Promise<Session[]>(resolve => { const r = db.transaction('sessions').objectStore('sessions').getAll(); r.onsuccess = () => resolve(r.result); });
    db.close(); return sessions;
  });
  expect(stored.filter(s => s.date < '2026-12-02')).toEqual(original.filter(s => s.date < '2026-12-02'));
  expect(stored.filter(s => s.date >= '2026-12-02')).toHaveLength(3);
  expect(stored.find(s => s.date === '2026-12-03')?.programTitle).toContain('Piernas y estabilidad');
  await page.screenshot({ path: info.outputPath('wednesday-biceps.png'), fullPage: true });
});

test('after the history-adjusted Wednesday, Thursday opens legs and keeps repeat upper work on Friday', async ({ page }) => {
  await seed(page, false, true, true);
  await expect(page.locator('#view-today .ex')).toHaveCount(4);
  for (let i = 0; i < 4; i++) await page.locator('#view-today .ex .chk').nth(i).click();
  await page.clock.setSystemTime(new Date('2026-12-03T12:00:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-03');
  await expect(page.locator('.program-title')).toContainText('Piernas y estabilidad');
  await expect(page.locator('#view-today .ex')).toHaveCount(5);
  await page.reload();
  await expect(page.locator('.program-title')).toContainText('Piernas y estabilidad');
});
