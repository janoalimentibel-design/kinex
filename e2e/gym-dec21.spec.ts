import { expect, test } from '@playwright/test';

test.use({ timezoneId: 'America/Argentina/Buenos_Aires', hasTouch: true, isMobile: true });

const dates = ['2026-12-21', '2026-12-22', '2026-12-23'];
const delivery = new Date('2026-12-20T12:00:00-03:00');
for (const returning of [false, true]) {
  test(`Plan delivers only the three new gym sessions on Dec 20 (returning=${returning})`, async ({ page }) => {
    await page.clock.install({ time: returning ? new Date('2026-12-18T12:00:00-03:00') : delivery });
    await page.goto('/');
    const date = page.getByLabel('Buscar día');
    const firstCheck = page.locator('#view-today .ex .chk').first();
    if (returning) {
      await expect(date).toHaveValue('2026-12-18');
      await expect(page.locator('.program-title')).toContainText('Gimnasio A');
      await firstCheck.tap();
      await expect(firstCheck).toHaveAttribute('aria-pressed', 'true');
      await page.clock.setSystemTime(delivery);
      await page.reload();
    }
    const plan = page.locator('.nav button', { hasText: 'Plan' });
    const sessions = page.locator('.routine-session');
    for (const day of dates) {
      await plan.tap();
      await expect(sessions).toHaveCount(3);
      await expect(sessions.locator('b').first()).toHaveText(dates[0]);
      await sessions.filter({ hasText: day }).tap();
      await expect(date).toHaveValue(day);
      await expect(page.locator('#view-today .ex').first()).toBeVisible();
      const groups = await page.locator('.dayhead .focus .gtag').allTextContents();
      expect(groups.length).toBeGreaterThan(0);
      expect(groups.length).toBeLessThanOrEqual(3);
      const duration = page.getByTestId('workout-duration');
      await expect(duration).toHaveText(/^≈(?:5[5-9]|60)(?:–(?:5[5-9]|60))? min$/);
    }
    await page.reload();
    await plan.tap();
    await expect(sessions).toHaveCount(3);
    await expect(sessions.locator('span:first-child > b')).toHaveText(dates);
    if (returning) {
      await sessions.first().tap();
      await date.fill('2026-12-18');
      await expect(firstCheck).toHaveAttribute('aria-pressed', 'true');
    }
  });
}
