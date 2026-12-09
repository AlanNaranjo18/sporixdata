import { expect, test, type Page } from '@playwright/test';
import { exampleMatch, PLAYERS, type ExampleOptions } from './partidoEjemplo';

/**
 * Capturas del README (docs/capturas/, 1280×800) con el partido ficticio contra "Club Ejemplo".
 * Se ejecutan aparte de las pruebas: `npm run capturas`.
 */
const OUT = 'docs/capturas';

async function load(page: Page, options: ExampleOptions = {}) {
  const match = exampleMatch(options);
  await page.addInitScript(
    ({ m, players }) => {
      localStorage.setItem('sporixdata:v1:match', m);
      localStorage.setItem('sporixdata:v1:roster', players);
    },
    { m: JSON.stringify(match), players: JSON.stringify(PLAYERS) },
  );
}

test('registro en vivo', async ({ page }) => {
  await load(page, { stopAt: { setNumber: 3, mode: 'live' } });
  await page.goto('/#/partido/registro');
  await expect(page.getByTestId('score-us')).toBeVisible();
  await page.screenshot({ path: `${OUT}/registro-en-vivo.png` });
});

test('inicio de set', async ({ page }) => {
  await load(page, { stopAt: { setNumber: 3, mode: 'start' } });
  await page.goto('/#/partido/set');
  await expect(page.getByRole('heading', { name: 'Set 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Halcones' }).click();
  await expect(page.getByRole('button', { name: 'Iniciar set 3' })).toBeEnabled();
  await page.screenshot({ path: `${OUT}/inicio-de-set.png` });
});

test('estadísticas', async ({ page }) => {
  await load(page);
  await page.goto('/#/partido/reporte');
  await expect(page.getByRole('heading', { name: 'Marcador por set' })).toBeVisible();
  await page.screenshot({ path: `${OUT}/estadisticas.png` });
});

test('mapas', async ({ page }) => {
  await load(page);
  await page.goto('/#/partido/mapas');
  await expect(page.getByRole('heading', { name: /Ataque: destino/ })).toBeVisible();
  await page.screenshot({ path: `${OUT}/mapas.png` });
});
