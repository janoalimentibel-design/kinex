import { expect, test } from '@playwright/test';
import { CATALOG, GROUPS } from '../src/data/exercises';

const requested = [
  'single_leg_hip_thrust', 'hams_bridge_steps', 'quadruped_kickback',
  'flutter_kicks', 'side_kick_through', 'split_stance_deadlift',
  'banded_squat_lateral_leg', 'alt_tuck_ups', 'bumper_dead_bug',
];

for (const id of requested) test(`${id}: searchable mobile card, three photos, zoom and persistent manual choice`, async ({ page }, testInfo) => {
  const exercise = CATALOG[id];
  await page.clock.install({ time: new Date('2026-12-01T12:00:00') });
  await page.goto('/');
  await page.locator('.nav button', { hasText: 'Biblioteca' }).click();
  await page.locator('.search').fill(exercise.name);
  const card = page.locator('.libcard').filter({ has: page.getByText(exercise.name, { exact: true }) });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText(GROUPS[exercise.group].label);
  await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await card.click();
  await expect(page.locator('.sheet h3').first()).toHaveText(exercise.name);
  await expect(page.locator('.lib-gallery .phase-lab-inline')).toHaveText(['Inicio', 'Medio', 'Final']);
  const sources: string[] = [];
  for (const label of ['Inicio', 'Medio', 'Final']) {
    const photo = page.getByRole('button', { name: `Ampliar ${exercise.name} · ${label}`, exact: true });
    const img = photo.locator('img');
    await expect.poll(() => img.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    sources.push((await img.getAttribute('src'))!);
    await photo.click();
    const zoom = page.getByRole('dialog', { name: `${exercise.name} · ${label} ampliada`, exact: true });
    await expect(zoom).toBeVisible();
    await expect(zoom.locator('.zoom-photo')).toHaveAttribute('src', sources.at(-1)!);
    await expect.poll(() => zoom.locator('.zoom-photo').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    await expect(zoom.locator('p')).not.toHaveText('');
    await zoom.getByRole('button', { name: 'Cerrar foto', exact: true }).click();
    await expect(zoom).not.toBeVisible();
    await expect(page.locator('.lib-gallery')).toBeVisible();
  }
  expect(new Set(sources).size).toBe(3);
  expect(await page.locator('.sheet').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator('.sheet').screenshot({ path: testInfo.outputPath(`${id}-sheet-390.png`) });
  await page.getByRole('button', { name: 'Agregar al día actual', exact: true }).click();
  await expect(page.locator('#view-today .ex .nm').filter({ hasText: exercise.name })).toBeVisible();
  await page.reload();
  await expect(page.locator('#view-today .ex .nm').filter({ hasText: exercise.name })).toBeVisible();
});
