import { expect, test, type Page } from '@playwright/test';
import { CATALOG } from '../src/data/exercises';
import { createDefaultPlan, type Session } from '../src/db/schema';
import { createSession } from '../src/logic/session';

test.use({ serviceWorkers: 'block' });

const oldA = ['sit_to_stand', 'glute_bridge', 'standing_calf_raise', 'seated_band_leg_curl', 'dead_bug'];
const oldB = ['lunge_back_assist', 'glute_bridge', 'standing_calf_raise', 'pallof', 'bird_dog'];
const newA = ['banded_squat_lateral_leg', 'quadruped_kickback', 'standing_calf_raise', 'hams_bridge_steps', 'dead_bug'];
const newB = ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'side_plank', 'flutter_kicks'];
const names = (ids: string[]) => ids.map(id => CATALOG[id].name);

function installedR4(): Session[] {
  const make = (date: string, label: string, ids: string[], groups: Session['groups']): Session => ({
    ...createSession(date), mode: 'mix', format: 'ext', groups,
    selectedExercises: [...ids], programTitle: `Viaje · Semana con bandas · ${label}`,
  });
  return [
    { ...make('2026-11-30', 'Espalda y pecho', ['band_row', 'band_press', 'pull_apart_back', 'incline_pushup'], ['espalda', 'pecho']),
      saved: true, completed: { band_row: true },
      exerciseLog: [{ id: 'band_row', name: 'Synthetic recorded row', group: 'espalda', completed: true }],
      setLogs: { band_row: [{ reps: 10, load: null, rpe: 6, done: true }] } },
    make('2026-12-01', 'Piernas y core', oldA, ['pierna', 'core']),
    make('2026-12-03', 'Pecho, hombros y tríceps', ['band_press', 'band_sh_press', 'incline_pushup', 'lat_raise_band', 'pressdown_band'], ['pecho', 'hombro']),
    make('2026-12-04', 'Espalda y bíceps', ['supine_row_band', 'hammer_band', 'face_pull', 'supine_band_pullover', 'alt_curl_band'], ['espalda', 'bicep']),
    make('2026-12-06', 'Piernas y estabilidad', oldB, ['pierna', 'core']),
  ];
}

async function seed(page: Page, sessions: Session[]) {
  await page.evaluate(async ({ sessions, plan }) => {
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
  }, { sessions, plan: { ...createDefaultPlan(), routineRevision: '2026-11-30-bandas-r4', reviewedWeek: '2026-11-30', week: '30 nov – 6 dic' } });
}

async function readSessions(page: Page): Promise<Session[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open('kinex');
      request.onsuccess = () => resolve(request.result);
    });
    const sessions = await new Promise<Session[]>(resolve => {
      const request = db.transaction('sessions').objectStore('sessions').getAll();
      request.onsuccess = () => resolve(request.result);
    });
    db.close();
    return sessions;
  });
}

async function openPlanDay(page: Page, date: string) {
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.locator('.routine-session', { hasText: date }).click();
  const variants = page.getByTestId('travel-variants');
  await expect(variants).toBeVisible();
  if (!await variants.evaluate(element => (element as HTMLDetailsElement).open)) await variants.locator('summary').click();
}

async function loadFreshWeek(page: Page) {
  await page.clock.install({ time: new Date('2026-11-28T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Cargar semana con pesas y bandas', exact: true }).click();
  await expect(page.locator('#view-today').getByText('Remo con banda', { exact: true })).toBeVisible();
}

async function expectTodayIds(page: Page, ids: string[]) {
  // Today groups the cards by muscle; the stored manual selection keeps its order.
  const groups = [...new Set(ids.map(id => CATALOG[id].group))];
  const visible = groups.flatMap(group => ids.filter(id => CATALOG[id].group === group));
  await expect(page.locator('#view-today .ex .nm')).toHaveText(names(visible));
}

async function checkPhoto(page: Page, id: string) {
  const name = CATALOG[id].name;
  const card = page.locator('#view-today .ex').filter({ has: page.locator('.nm', { hasText: name }) });
  if (!await card.evaluate(element => element.classList.contains('open'))) await card.locator('.ex-head').click();
  const photo = card.getByRole('button', { name: `Ampliar ${name} · Final`, exact: true });
  await photo.click();
  const dialog = page.getByRole('dialog', { name: `${name} · Final ampliada`, exact: true });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.locator('.zoom-photo').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await dialog.getByRole('button', { name: 'Cerrar foto', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(card.getByRole('button', { name: `Marcar ${name}`, exact: true })).toHaveAttribute('aria-pressed', 'false');
}

test('Plan loads the two new bases normally and exposes all nine requested exercises through its bases and variants', async ({ page }, testInfo) => {
  await loadFreshWeek(page);
  await openPlanDay(page, '2026-12-01');
  await expectTodayIds(page, newA);
  await expect(page.getByLabel('Variante de glúteos', { exact: true })).toHaveValue('quadruped_kickback');
  await expect(page.getByLabel('Variante de isquiotibiales', { exact: true })).toHaveValue('hams_bridge_steps');
  const options = await page.getByTestId('travel-variants').locator('option').evaluateAll(options => options.map(option => (option as HTMLOptionElement).value));
  for (const id of ['single_leg_hip_thrust', 'quadruped_kickback', 'hams_bridge_steps']) expect(options).toContain(id);
  await checkPhoto(page, 'quadruped_kickback');
  await page.screenshot({ path: testInfo.outputPath('new-travel-a-390.png') });
  await openPlanDay(page, '2026-12-06');
  await expectTodayIds(page, newB);
  const core = page.getByLabel('Variante de core', { exact: true });
  await expect(core).toHaveValue('flutter_kicks');
  for (const id of ['flutter_kicks', 'side_kick_through', 'bumper_dead_bug', 'alt_tuck_ups']) await expect(core.locator(`option[value="${id}"]`)).toHaveCount(1);
  await expect(core.locator('option[value="bumper_dead_bug"]')).toContainText('Avanzado opcional');
  await checkPhoto(page, 'flutter_kicks');
  await page.reload();
  await openPlanDay(page, '2026-12-06');
  await expectTodayIds(page, newB);
});

test('normal startup upgrades already selected r4 sessions, keeps recorded Monday intact, and is stable on reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-01T12:00:00') });
  await page.goto('/');
  await expect(page.locator('.logo')).toBeVisible();
  const before = installedR4();
  await seed(page, before);
  await page.reload();
  await expectTodayIds(page, newA);
  const updated = await readSessions(page);
  expect(updated).toHaveLength(5);
  expect(updated.find(session => session.date === '2026-11-30')).toEqual(before[0]);
  expect(updated.find(session => session.date === '2026-12-06')?.selectedExercises).toEqual(newB);
  await page.reload();
  await expectTodayIds(page, newA);
  expect(await readSessions(page)).toEqual(updated);
});

test('r4 optional kettlebell and gym choices survive startup with their old exercises and doses', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-01T12:00:00') });
  await page.goto('/');
  await expect(page.locator('.logo')).toBeVisible();
  const before = installedR4();
  const chosen = before[1];
  chosen.selectedExercises = ['kettlebell_sit_to_stand', ...oldA.slice(1), 'leg_press_incline'];
  chosen.manuallyEdited = true;
  chosen.replacements = { sit_to_stand: 'kettlebell_sit_to_stand' };
  await seed(page, before);
  await page.reload();
  const expected = chosen.selectedExercises.map(id => id === 'glute_bridge' ? 'quadruped_kickback' : id === 'seated_band_leg_curl' ? 'hams_bridge_steps' : id);
  await expectTodayIds(page, expected.filter(id => CATALOG[id].group === 'pierna').concat(expected.filter(id => CATALOG[id].group === 'core')));
  await expect(page.getByRole('button', { name: /Tengo gimnasio/ })).toHaveCount(0);
  const deadBug = page.locator('#view-today .ex').filter({ has: page.getByText('Dead Bug', { exact: true }) });
  await expect(deadBug.locator('.sub')).toContainText('2×6–8 c/lado');
  expect((await readSessions(page)).find(session => session.date === chosen.date)).toEqual({ ...chosen, selectedExercises: expected });
  await page.reload();
  await expectTodayIds(page, expected.filter(id => CATALOG[id].group === 'pierna').concat(expected.filter(id => CATALOG[id].group === 'core')));
});

test('family choices replace one slot, persist after reload, and only select an advanced core on an explicit change', async ({ page }) => {
  await loadFreshWeek(page);
  await openPlanDay(page, '2026-12-01');
  await page.getByLabel('Variante de glúteos', { exact: true }).selectOption('glute_bridge');
  await page.getByLabel('Variante de isquiotibiales', { exact: true }).selectOption('seated_band_leg_curl');
  const changedA = newA.map(id => id === 'quadruped_kickback' ? 'glute_bridge' : id === 'hams_bridge_steps' ? 'seated_band_leg_curl' : id);
  await expectTodayIds(page, changedA);
  await page.reload();
  await openPlanDay(page, '2026-12-01');
  await expectTodayIds(page, changedA);
  await expect(page.getByLabel('Variante de glúteos', { exact: true })).toHaveValue('glute_bridge');
  await openPlanDay(page, '2026-12-06');
  await expectTodayIds(page, newB);
  for (const id of ['side_kick_through', 'bumper_dead_bug', 'alt_tuck_ups']) {
    await page.getByLabel('Variante de core', { exact: true }).selectOption(id);
    await expectTodayIds(page, [...newB.slice(0, 4), id]);
    await checkPhoto(page, id);
    await page.reload();
    await openPlanDay(page, '2026-12-06');
    await expect(page.getByLabel('Variante de core', { exact: true })).toHaveValue(id);
    await expectTodayIds(page, [...newB.slice(0, 4), id]);
  }
});

test('a partial set locks its family and saving the session locks both family choices', async ({ page }) => {
  await loadFreshWeek(page);
  await openPlanDay(page, '2026-12-01');
  await page.getByRole('button', { name: 'Marcar Quadruped kickback', exact: true }).click();
  await expect(page.getByLabel('Variante de glúteos', { exact: true })).toBeDisabled();
  await expect(page.getByLabel('Variante de isquiotibiales', { exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Marcar Quadruped kickback', exact: true }).click();
  await expect(page.getByLabel('Variante de glúteos', { exact: true })).toBeEnabled();
  const patch = async (saved: boolean) => page.evaluate(async saved => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const request = indexedDB.open('kinex');
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('sessions', 'readwrite');
      const store = tx.objectStore('sessions');
      const request = store.get('2026-12-01');
      request.onsuccess = () => store.put({ ...request.result, saved,
        setLogs: { quadruped_kickback: [{ reps: 8, load: null, rpe: null, done: false }] } });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, saved);
  await patch(false);
  await page.reload();
  await openPlanDay(page, '2026-12-01');
  await expect(page.getByLabel('Variante de glúteos', { exact: true })).toBeDisabled();
  await expect(page.getByLabel('Variante de isquiotibiales', { exact: true })).toBeEnabled();
  await expectTodayIds(page, newA);
  await patch(true);
  await page.reload();
  await openPlanDay(page, '2026-12-01');
  await expect(page.getByLabel('Variante de glúteos', { exact: true })).toBeDisabled();
  await expect(page.getByLabel('Variante de isquiotibiales', { exact: true })).toBeDisabled();
  expect((await readSessions(page)).find(session => session.date === '2026-12-01')?.setLogs?.quadruped_kickback).toEqual([{ reps: 8, load: null, rpe: null, done: false }]);
});
