import { expect, test } from '@playwright/test';

test.use({ timezoneId: 'America/Argentina/Buenos_Aires', hasTouch: true, isMobile: true });

for (const returning of [false, true]) {
  test(`gym sessions open in order and survive reload (returning=${returning})`, async ({ page }) => {
    const start = new Date('2026-12-18T12:00:00-03:00');
    await page.clock.install({ time: returning ? new Date('2026-12-11T12:00:00-03:00') : start });
    await page.goto('/');
    const names = page.locator('#view-today .ex .nm');
    const checks = page.locator('#view-today .ex .chk');
    const date = page.getByLabel('Buscar día');
    if (returning) {
      await expect(date).toHaveValue('2026-12-11');
      await expect(names.first()).toHaveText('Remo con banda');
      await checks.first().tap();
      await expect(checks.first()).toHaveAttribute('aria-pressed', 'true');
      await page.clock.setSystemTime(start);
      await page.reload();
    }
    await expect(date).toHaveValue('2026-12-18');
    await expect(names).toHaveCount(6);
    await expect(names.first()).toHaveText(/Press de banca inclinado/i);
    await expect(page.locator('.program-title')).toContainText('Gimnasio A');
    const first = await names.allTextContents();
    expect(new Set(first).size).toBe(first.length);
    for (const [i] of first.entries()) {
      await checks.nth(i).tap();
      await expect(checks.nth(i)).toHaveAttribute('aria-pressed', 'true');
    }
    await page.reload();
    await expect(names).toHaveText(first);
    await expect(page.locator('#view-today .ex .chk[aria-pressed=true]')).toHaveCount(first.length);
    await page.clock.setSystemTime(new Date('2026-12-19T12:00:00-03:00'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(names).toHaveCount(6);
    await expect(names.first()).toHaveText(/Polea alta al pecho/i);
    await expect(page.locator('.program-title')).toContainText('Gimnasio B');
    await expect(date).toHaveValue('2026-12-19');
    const second = await names.allTextContents();
    expect(second).not.toEqual(first);
    await page.reload();
    await expect(names).toHaveText(second);
    if (returning) {
      await date.fill('2026-12-11');
      await expect(names.first()).toHaveText('Remo con banda');
      await expect(checks.first()).toHaveAttribute('aria-pressed', 'true');
    }
  });
}
