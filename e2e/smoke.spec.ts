import { expect, test } from '@playwright/test';

test('la página de inicio carga con el logo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Inicio' })).toBeVisible();
  await expect(page.getByTestId('brand-logo')).toBeVisible();
});
