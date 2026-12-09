import { expect, test } from '@playwright/test';
import { addPlayers, dismissNotice, opponentErrors } from './helpers';

test('playa: pareja → partido de 2 sets con avisos → sacadores', async ({ page }) => {
  await addPlayers(page, [
    [2, 'Bea', 'Punta'],
    [5, 'Eva', 'Punta'],
  ]);

  await page.goto('/#/partido/nuevo');
  await page.getByRole('radio', { name: 'Playa' }).check();
  await page.getByLabel('Rival').fill('Delfines');
  await page.getByLabel('Jugador 1').selectOption({ label: '#2 Bea' });
  await page.getByLabel('Jugador 2').selectOption({ label: '#5 Eva' });
  await page.getByRole('button', { name: 'Crear partido' }).click();

  for (let set = 1; set <= 2; set++) {
    await expect(page.getByRole('heading', { name: `Set ${set}` })).toBeVisible();
    await page.getByRole('button', { name: '#2 Bea' }).click();
    await page.getByRole('button', { name: 'Nosotros' }).click();
    await page.getByRole('button', { name: `Iniciar set ${set}` }).click();

    await expect(page.getByRole('button', { name: '#2 Bea, saca' })).toBeVisible();
    await expect(page.getByRole('button', { name: '⇄ Cambio' })).toHaveCount(0);

    await opponentErrors(page, 6);
    await page
      .getByRole('toolbar', { name: 'Acciones del partido' })
      .getByRole('button', { name: 'Error rival' })
      .click();
    // 7 puntos: cambio de cancha.
    await expect(
      page.getByRole('button', { name: /Cambio de cancha\. Toca para cerrar/ }),
    ).toBeVisible();
    await dismissNotice(page);
    await opponentErrors(page, 14);

    if (set === 1) {
      await expect(page.getByRole('heading', { name: 'Set 1 para NOSOTROS 21–0' })).toBeVisible();
      await page.getByRole('link', { name: 'Iniciar set 2' }).click();
    }
  }
  await expect(
    page.getByRole('heading', { name: /Partido terminado: gana NOSOTROS 2–0/ }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Ver reporte' }).click();
  const servers = page.getByRole('region', { name: 'Sacadores' });
  await expect(servers.getByRole('row', { name: /#2 Bea/ })).toContainText('42/42 (100 %)');
  await expect(page.getByRole('region', { name: 'Rotaciones' })).toHaveCount(0);
});
