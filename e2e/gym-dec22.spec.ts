import { expect, test } from '@playwright/test';
import { CATALOG } from '../src/data/exercises';

test.use({ timezoneId: 'America/Argentina/Buenos_Aires', hasTouch: true, isMobile: true });

test('one Monday check keeps Tuesday distinct and changing to back retains weights', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-21T12:00:00-03:00') });
  await page.goto('/');
  const date = page.getByLabel('Buscar día');
  const names = page.locator('#view-today .ex .nm');
  const checks = page.locator('#view-today .ex .chk[aria-pressed=true]');
  const groups = page.locator('.dayhead .gtag');
  const catalog = Object.values(CATALOG);
  const verifyWeights = async () => {
    const visible = await names.allTextContents();
    expect(visible.length).toBeGreaterThan(0);
    for (const name of visible) {
      const exercise = catalog.find(e => e.name === name);
      expect(exercise?.modes, name).toContain('peso');
      expect(name).not.toMatch(/banda/i);
      expect(exercise?.group).not.toBe('pecho');
    }
    return visible;
  };
  await expect(date).toHaveValue('2026-12-21');
  await expect(names.first()).toHaveText(/press de banca/i);
  const monday = await names.first().innerText();
  await page.locator('#view-today .ex .chk').first().tap();
  await expect(checks).toHaveCount(1);
  await page.clock.setSystemTime(new Date('2026-12-22T12:00:00-03:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(date).toHaveValue('2026-12-22');
  await expect(names).toHaveCount(8);
  await expect(checks).toHaveCount(0);
  await expect(groups.filter({ hasText: 'Pecho' })).toHaveCount(0);
  const tuesday = await verifyWeights();
  expect(tuesday).not.toContain(monday);
  await page.reload();
  await expect(names).toHaveText(tuesday);
  await page.getByRole('button', { name: 'Cambiar grupos' }).tap();
  const chips = page.locator('.grpchip');
  for (const chip of await chips.all()) {
    if ((await chip.getAttribute('aria-pressed') === 'true') !== (await chip.innerText() === 'Espalda')) await chip.tap();
  }
  await page.getByRole('button', { name: 'Aplicar', exact: true }).tap();
  await expect(groups).toHaveText(['Espalda']);
  const back = await verifyWeights();
  for (const name of back) expect(catalog.find(e => e.name === name)?.group).toBe('espalda');
  await page.reload();
  await expect(names).toHaveText(back);
  await date.fill('2026-12-21');
  await expect(checks).toHaveCount(1);
  await expect(names.first()).toHaveText(monday);
});
