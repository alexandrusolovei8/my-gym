import { expect, test, type Page } from '@playwright/test';

/** Waits until the service worker has precached the app and controls the page. */
async function waitForOfflineReady(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // The first visit installs the worker; a reload puts the page under its control.
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
}

test('works offline after the first visit, including deep links and saved data', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await waitForOfflineReady(page);

  // Log something while online.
  await page.getByRole('button', { name: /Empezar entrenamiento/ }).click();
  await page.getByRole('link', { name: /Añadir ejercicio/ }).click();
  await page.getByRole('searchbox').fill('sentadilla');
  await page.getByRole('button', { name: /^Sentadilla\s*Cuádriceps · Barra$/ }).click();
  await expect(page.getByRole('region', { name: 'Sentadilla' })).toBeVisible();

  // Cut the network: the app shell, client routes and IndexedDB data still work.
  await context.setOffline(true);

  await page.reload();
  await expect(page.getByRole('region', { name: 'Sentadilla' })).toBeVisible();

  await page.goto('/history');
  await expect(page.getByRole('heading', { level: 1, name: 'Historial' })).toBeVisible();

  await page.goto('/routines');
  await page.getByRole('button', { name: /Nueva rutina/ }).click();
  await expect(page.getByRole('textbox', { name: 'Nombre de la rutina' })).toBeVisible();
});

test('serves an installable manifest', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);

  const manifest = (await response.json()) as {
    name: string;
    display: string;
    start_url: string;
    icons: { sizes: string; purpose?: string }[];
  };
  expect(manifest).toMatchObject({ name: 'GymLog', display: 'standalone', start_url: './' });
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
  expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
});
