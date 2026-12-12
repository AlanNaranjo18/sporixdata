import { expect, test } from '@playwright/test';
import { addPlayers, opponentErrors } from './helpers';

test('piso: plantilla → partido de 3 sets → estadísticas y PDF', async ({ page }) => {
  // El menú Compartir del sistema no se puede responder en la prueba: se simula y se anota el archivo.
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { __shared: shared });
    navigator.canShare = () => true;
    navigator.share = (data?: ShareData) => {
      shared.push(data?.files?.[0]?.name ?? '');
      return Promise.resolve();
    };
  });
  await addPlayers(page, [
    [1, 'Ana', 'Armador'],
    [2, 'Bea', 'Punta'],
    [3, 'Caro', 'Central'],
    [4, 'Dani', 'Opuesto'],
    [5, 'Eva', 'Punta'],
    [6, 'Fer', 'Central'],
    [10, 'Lia', 'Líbero'],
  ]);

  await page.goto('/#/partido/nuevo');
  await page.getByLabel('Rival').fill('Tigres');
  await page.getByRole('button', { name: 'Crear partido' }).click();

  for (let set = 1; set <= 3; set++) {
    await expect(page.getByRole('heading', { name: `Set ${set}` })).toBeVisible();
    if (set === 1) {
      const names = ['Ana', 'Bea', 'Caro', 'Dani', 'Eva', 'Fer'];
      for (let p = 0; p < 6; p++) {
        await page
          .getByLabel(`P${p + 1}`, { exact: true })
          .selectOption({ label: `#${p + 1} ${names[p]}` });
      }
    }
    await page.getByRole('button', { name: 'Nosotros' }).click();
    await page.getByRole('button', { name: `Iniciar set ${set}` }).click();

    // Un ace a toques (el sacador viene sugerido) y el resto con "Error rival".
    await page
      .getByRole('group', { name: 'Evaluación' })
      .getByRole('button', { name: /^# / })
      .click();
    await expect(page.getByTestId('score-us')).toHaveText('1');
    await opponentErrors(page, 24);

    if (set < 3) {
      await expect(
        page.getByRole('heading', { name: `Set ${set} para NOSOTROS 25–0` }),
      ).toBeVisible();
      await page.getByRole('link', { name: `Iniciar set ${set + 1}` }).click();
    }
  }
  await expect(
    page.getByRole('heading', { name: /Partido terminado: gana NOSOTROS 3–0/ }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Ver reporte' }).click();
  await expect(page.getByRole('heading', { name: 'Estadísticas', level: 1 })).toBeVisible();
  await expect(page.getByTestId('card-serveEff')).toHaveText('1,00');
  const sets = page.getByRole('region', { name: 'Marcador por set' });
  await expect(sets.getByRole('row', { name: /Set 3/ })).toContainText('25');
  await expect(page.getByRole('region', { name: 'Rotaciones' })).toBeVisible();

  await page.getByRole('link', { name: '⬇ Descargar PDF' }).click();
  await expect(page.getByRole('heading', { name: 'Reporte en PDF', level: 1 })).toBeVisible();
  await expect(page.getByTestId('pdf-attack')).toBeVisible();
  await expect(page.getByRole('button', { name: '⬇ Descargar PDF' })).toBeEnabled();
  const pdfName = /^sporixdata-\d{4}-\d{2}-\d{2}-.+\.pdf$/;
  const touch = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  if (touch) {
    // Celular: primero se genera y con un segundo toque se abre Compartir (Guardar en Archivos…).
    await page.getByRole('button', { name: '⬇ Descargar PDF' }).click();
    await page.getByRole('button', { name: '📤 Guardar o compartir PDF' }).click();
    await expect(page.getByText('PDF listo.')).toBeVisible();
    const shared: unknown = await page.evaluate(() => Reflect.get(window, '__shared'));
    expect(shared).toEqual([expect.stringMatching(pdfName)]);
  } else {
    // Computador: se descarga.
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: '⬇ Descargar PDF' }).click();
    expect((await download).suggestedFilename()).toMatch(pdfName);
    await expect(page.getByText('PDF listo.')).toBeVisible();
  }
  await page.getByRole('link', { name: 'Jugadores' }).click();
  await expect(page.getByRole('heading', { name: 'Jugadores', level: 1 })).toBeVisible();
  // Tabla en pantallas anchas; tarjetas (sin scroll horizontal) en las angostas.
  await expect(
    page.getByText('Partido', { exact: true }).filter({ visible: true }).first(),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Estadísticas' }).click();

  // El partido sobrevive a una recarga.
  await page.reload();
  await expect(page.getByTestId('card-serveEff')).toHaveText('1,00');
});
