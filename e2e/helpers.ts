import { expect, type Page } from '@playwright/test';

export async function addPlayers(page: Page, players: [number, string, string][]) {
  await page.goto('/#/plantilla');
  for (const [number, name, role] of players) {
    await page.getByLabel('Número').first().fill(String(number));
    await page.getByLabel('Nombre').first().fill(name);
    await page.getByLabel('Rol').first().selectOption({ label: role });
    await page.getByRole('button', { name: 'Agregar' }).click();
    await expect(page.getByRole('cell', { name, exact: true })).toBeVisible();
  }
}

/** Cierra el aviso grande de playa si está abierto. */
export async function dismissNotice(page: Page) {
  const notice = page.getByRole('button', { name: /Toca para cerrar/ });
  if ((await notice.count()) > 0) await notice.click();
}

/** Suma `n` puntos con "Error rival". */
export async function opponentErrors(page: Page, n: number) {
  const button = page
    .getByRole('toolbar', { name: 'Acciones del partido' })
    .getByRole('button', { name: 'Error rival' });
  for (let i = 0; i < n; i++) {
    await dismissNotice(page);
    await button.click();
  }
  await dismissNotice(page);
}
