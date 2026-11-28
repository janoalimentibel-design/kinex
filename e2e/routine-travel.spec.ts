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
