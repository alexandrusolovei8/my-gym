import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

/** Logs one bench set with the given weight (from 0, in 2,5 kg steps) and finishes. */
async function trainBench(page: Page, weightKg: number) {
  await page.goto('/');
  await page.getByRole('button', { name: /Empezar entrenamiento/ }).click();
  await page.getByRole('link', { name: /Añadir ejercicio/ }).click();
  await page.getByRole('searchbox').fill('banca');
  await page.getByRole('button', { name: /^Press de banca\s*Pecho · Barra$/ }).click();

  const bench = page.getByRole('region', { name: 'Press de banca' });
  const weight = bench.getByRole('textbox', { name: 'Peso de la serie 1 en kg' });
  await weight.fill(String(weightKg));
  await weight.press('Enter');
  const reps = bench.getByRole('textbox', { name: 'Repeticiones de la serie 1' });
  await reps.fill('8');
  await reps.press('Enter');
  await bench.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).click();
  return bench;
}

async function finish(page: Page) {
  await page.getByRole('button', { name: 'Terminar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Terminar entrenamiento' }).click();
  // Finishing saves and goes back to Home.
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: /Empezar entrenamiento/ })).toBeVisible();
}

test('train twice, beat a record, check progress and round-trip a backup', async ({ page }) => {
  // First session: the baseline.
  await trainBench(page, 60);
  await finish(page);

  // Second session: heavier, so the set is flagged as a record live.
  const bench = await trainBench(page, 70);
  await expect(bench.getByRole('button', { name: /Récord personal: peso máximo/ })).toBeVisible();
  await expect(bench.getByText(/Última vez \(hoy\):/)).toContainText('60×8');
  await finish(page);

  // History lists both sessions.
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Historial' })
    .click();
  await expect(page.getByRole('link', { name: /1 serie/ })).toHaveCount(2);

  // Progress shows the record and the exercise detail.
  await page.getByRole('link', { name: 'Progreso' }).click();
  const records = page.getByRole('region', { name: 'Últimos récords' });
  await expect(records.getByText('70 kg', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /^Press de banca/ }).click();
  await expect(page.locator('.recharts-surface')).toBeVisible();

  // Export a backup, wipe the data and import it back.
  await page.goto('/settings');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar copia de seguridad (JSON)' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^gymlog-copia-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await download.path();
  const backup = JSON.parse(await readFile(path, 'utf8')) as { data: { workouts: unknown[] } };
  expect(backup.data.workouts).toHaveLength(2);

  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const request = indexedDB.deleteDatabase('gymlog');
        request.onsuccess =
          request.onerror =
          request.onblocked =
            () => {
              resolve();
            };
      }),
  );
  await page.reload();
  await page.getByLabel('Importar copia de seguridad', { exact: true }).last().setInputFiles(path);
  const dialog = page.getByRole('dialog', { name: '¿Importar esta copia?' });
  await expect(dialog).toContainText('2 entrenamientos, 2 series');
  await dialog.getByRole('button', { name: 'Importar' }).click();
  await expect(page.getByText(/Importado: \d+ nuevos/)).toBeVisible();

  await page.goto('/history');
  await expect(page.getByRole('link', { name: /1 serie/ })).toHaveCount(2);
});

test('swipe a set to the left to delete it, then undo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Empezar entrenamiento/ }).click();
  await page.getByRole('link', { name: /Añadir ejercicio/ }).click();
  await page.getByRole('searchbox').fill('banca');
  await page.getByRole('button', { name: /^Press de banca\s*Pecho · Barra$/ }).click();
  const bench = page.getByRole('region', { name: 'Press de banca' });
  await bench.getByRole('button', { name: /Añadir serie/ }).click();
  await expect(bench.getByRole('listitem')).toHaveCount(2);

  // Drag the second row to the left with a touch-like pointer.
  const row = bench.getByRole('listitem').nth(1);
  const box = await row.boundingBox();
  if (!box) throw new Error('row not visible');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width - 20, y);
  await page.mouse.down();
  for (let step = 1; step <= 10; step++) {
    await page.mouse.move(box.x + box.width - 20 - step * 20, y);
  }
  await page.mouse.up();

  await expect(bench.getByRole('listitem')).toHaveCount(1);
  await page.getByRole('status').getByRole('button', { name: 'Deshacer' }).click();
  await expect(bench.getByRole('listitem')).toHaveCount(2);

  // A short drag is not a delete.
  const first = bench.getByRole('listitem').first();
  const firstBox = await first.boundingBox();
  if (!firstBox) throw new Error('row not visible');
  await page.mouse.move(firstBox.x + firstBox.width - 20, firstBox.y + 20);
  await page.mouse.down();
  await page.mouse.move(firstBox.x + firstBox.width - 60, firstBox.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect(bench.getByRole('listitem')).toHaveCount(2);
});

test('the ?demo=1 link opens a filled app that can be emptied in one tap', async ({ page }) => {
  await page.goto('/?demo=1');
  const exit = page.getByRole('button', { name: 'Salir de la demo' });
  await expect(exit).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: /Última sesión/ })).toBeVisible();

  await exit.click();
  await expect(exit).toBeHidden();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Probar con datos de ejemplo' })).toBeVisible();
});
