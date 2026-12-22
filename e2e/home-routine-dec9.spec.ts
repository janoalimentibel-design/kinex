import { expect, test, type Page } from '@playwright/test';
import { CATALOG, GROUPS } from '../src/data/exercises';
import { createDefaultPlan, type Session } from '../src/db/schema';
import { createSession } from '../src/logic/session';
import { estimateWorkoutDuration } from '../src/logic/workoutDuration';

test.use({ serviceWorkers: 'block' });
const expectedDates = ['2026-12-09', '2026-12-10', '2026-12-12', '2026-12-13', '2026-12-15'];

function priorSessions(): Session[] {
  return [
    { ...createSession('2026-12-04'), groups: ['hombro', 'bicep'], saved: true,
      selectedExercises: ['band_sh_press', 'hammer_band'], completed: { band_sh_press: true, hammer_band: true },
      exerciseLog: [{ id: 'band_sh_press', name: 'Synthetic recorded press', group: 'hombro', completed: true }, { id: 'hammer_band', name: 'Synthetic recorded curl', group: 'bicep', completed: true }],
      setLogs: { hammer_band: [{ reps: 10, load: null, rpe: 7, done: true }] } },
    { ...createSession('2026-12-07'), groups: ['pierna', 'core'],
      programTitle: 'Viaje · Semana con bandas · Piernas y estabilidad',
      selectedExercises: ['lunge_back_assist', 'split_stance_deadlift', 'standing_calf_raise', 'side_plank', 'flutter_kicks'] },
    { ...createSession('2026-12-08'), groups: ['pecho', 'espalda'],
      programTitle: 'Viaje · Semana con bandas · Pecho, espalda y tríceps',
      selectedExercises: ['band_press', 'band_row', 'pushup', 'pull_apart_back', 'close_band'] },
  ];
}

async function initialize(page: Page) {
  await page.clock.install({ time: new Date('2026-12-09T12:00:00') });
  await page.goto('/');
  await expect(page.locator('.version')).toHaveText('v3.77');
  const sessions = priorSessions();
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
  }, { sessions, plan: { ...createDefaultPlan(), routineRevision: '2026-11-30-bandas-r9' } });
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-09');
  await expect(page.locator('#view-today .ex').first()).toBeVisible();
  return sessions;
}

async function readSessions(page: Page): Promise<Session[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const request = indexedDB.open('kinex'); request.onsuccess = () => resolve(request.result); });
    const sessions = await new Promise<Session[]>(resolve => { const request = db.transaction('sessions').objectStore('sessions').getAll(); request.onsuccess = () => resolve(request.result); });
    db.close();
    return sessions;
  });
}

test('December 9 starts the new five-block routine, keeps prior records and does not present missed Monday or Tuesday as training', async ({ page }, info) => {
  const original = await initialize(page);
  await expect(page.getByLabel('Minutos totales de entrenamiento', { exact: true })).toBeVisible();
  await expect(page.locator('#view-today .program-title')).not.toContainText('Viaje');
  await expect(page.getByRole('button', { name: 'Abrir bloque con bandas', exact: true })).toHaveCount(0);
  const stored = await readSessions(page);
  expect(stored.filter(session => session.date < '2026-12-09')).toEqual(original);
  expect(stored.filter(session => session.date >= '2026-12-09').map(session => session.date)).toEqual(expectedDates);
  const ids = stored.find(session => session.date === '2026-12-09')!.selectedExercises;
  expect(ids?.length).toBeGreaterThan(0);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.reload();
  await expect(page.getByLabel('Buscar día')).toHaveValue('2026-12-09');
  expect((await readSessions(page)).find(session => session.date === '2026-12-09')?.selectedExercises).toEqual(ids);
  await page.locator('.nav button', { hasText: 'Plan' }).click();
  for (const date of expectedDates) await expect(page.locator('.routine-session', { hasText: date })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('december-home-plan-390.png'), fullPage: true });
});

test('changing both groups keeps populated home-only choices on focus and reload, while history remains unchanged', async ({ page }) => {
  const original = await initialize(page);
  const currentGroups = await page.locator('#view-today .grp-head .gn').allTextContents();
  const alternatives = [['Pecho', 'Tríceps'], ['Espalda', 'Bíceps'], ['Piernas', 'Hombro']];
  const chosen = alternatives.find(pair => pair.every(group => !currentGroups.includes(group)))!;
  expect(chosen).toBeDefined();
  const open = page.getByRole('button', { name: 'Cambiar grupos', exact: false });
  await expect(open).toBeVisible();
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Cambiar grupos', exact: true });
  await expect(dialog).toBeVisible();
  for (const group of currentGroups) await dialog.getByRole('button', { name: group, exact: true }).click();
  for (const group of chosen) await dialog.getByRole('button', { name: group, exact: true }).click();
  await dialog.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('#view-today .grp-head .gn')).toHaveText(chosen);
  await expect(page.locator('#view-today .ex').first()).toBeVisible();
  const stored = (await readSessions(page)).find(session => session.date === '2026-12-09')!;
  expect(stored.groups.map(group => GROUPS[group].label)).toEqual(chosen);
  expect(stored.selectedExercises?.length).toBeGreaterThan(0);
  for (const id of stored.selectedExercises!) {
    expect(chosen).toContain(GROUPS[CATALOG[id].group].label);
    expect(CATALOG[id].name).not.toMatch(/banco|máquina|polea|barra|colgado|dominada/i);
  }
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#view-today .grp-head .gn')).toHaveText(chosen);
  await page.reload();
  await expect(page.locator('#view-today .grp-head .gn')).toHaveText(chosen);
  expect((await readSessions(page)).find(session => session.date === stored.date)?.selectedExercises).toEqual(stored.selectedExercises);
  expect((await readSessions(page)).filter(session => session.date < stored.date)).toEqual(original);
});

test('the displayed estimate follows the actual exercises after removing one and adding it back from Library', async ({ page }) => {
  await initialize(page);
  const before = await readSessions(page);
  const beforeMap = Object.fromEntries(before.map(session => [session.date, session]));
  const current = beforeMap['2026-12-09'];
  const initialTiming = estimateWorkoutDuration(current, CATALOG, beforeMap)!;
  await expect(page.locator('#view-today .dayhead .meta b').first()).toHaveText(initialTiming.label);
  const firstId = current.selectedExercises![0], name = CATALOG[firstId].name;
  const first = page.locator('#view-today .ex').filter({ has: page.locator('.nm', { hasText: name }) });
  await first.locator('.ex-head').click();
  await first.getByRole('button', { name: 'Quitar del día', exact: true }).click();
  await expect(page.locator('#view-today .ex')).toHaveCount(current.selectedExercises!.length - 1);
  const after = await readSessions(page), afterMap = Object.fromEntries(after.map(session => [session.date, session]));
  const reduced = estimateWorkoutDuration(afterMap[current.date], CATALOG, afterMap)!;
  expect(reduced.maxSeconds).toBeLessThan(initialTiming.maxSeconds);
  await expect(page.locator('#view-today .dayhead .meta b').first()).toHaveText(reduced.label);
  await page.locator('.nav button', { hasText: 'Biblioteca' }).click();
  await page.locator('.search').fill(name);
  await page.locator('.libcard').filter({ has: page.getByText(name, { exact: true }) }).click();
  await page.getByRole('button', { name: 'Agregar al día actual', exact: true }).click();
  await expect(page.locator('#view-today .ex')).toHaveCount(current.selectedExercises!.length);
  const restored = await readSessions(page), restoredMap = Object.fromEntries(restored.map(session => [session.date, session]));
  const restoredTiming = estimateWorkoutDuration(restoredMap[current.date], CATALOG, restoredMap)!;
  expect(restoredTiming.maxSeconds).toBeGreaterThan(reduced.maxSeconds);
  await expect(page.locator('#view-today .dayhead .meta b').first()).toHaveText(restoredTiming.label);
  await page.reload();
  await expect(page.locator('#view-today .dayhead .meta b').first()).toHaveText(restoredTiming.label);
});
