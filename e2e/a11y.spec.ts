import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** WCAG 2.1 A and AA rules. */
async function expectNoViolations(page: Page, screen: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact ?? 'n/a'}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary, `axe violations on ${screen}`).toEqual([]);
}

test('every screen passes axe (WCAG 2.1 AA) with realistic data', async ({ page }) => {
  await page.goto('/');
  await expectNoViolations(page, 'home (empty)');

  await page.getByRole('button', { name: 'Probar con datos de ejemplo' }).click();
  await expect(page.getByText(/semanas seguidas/)).toBeVisible();
  await expectNoViolations(page, 'progress');

  await page.getByRole('link', { name: /^Press de banca/ }).click();
  await expect(page.getByRole('group', { name: 'Métrica' })).toBeVisible();
  await expect(page.locator('.recharts-surface')).toBeVisible();
  await expectNoViolations(page, 'exercise progress');

  await page.goto('/history');
  await expectNoViolations(page, 'history');
  await page
    .getByRole('link', { name: /series/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expectNoViolations(page, 'workout detail');

  await page.goto('/routines');
  await expectNoViolations(page, 'routines');
  await page.getByRole('link', { name: /Torso/ }).click();
  await expect(page.getByRole('textbox', { name: 'Nombre de la rutina' })).toBeVisible();
  await expectNoViolations(page, 'routine editor');

  await page.goto('/settings');
  await expectNoViolations(page, 'settings');

  await page.goto('/');
  await expect(page.getByRole('link', { name: /Última sesión/ })).toBeVisible();
  await expectNoViolations(page, 'home dashboard');
  await page.getByRole('button', { name: 'Empezar Torso' }).click();
  await expect(page.getByRole('region', { name: 'Press de banca' })).toBeVisible();
  await page.getByRole('button', { name: 'Marcar la serie 1 como hecha' }).first().click();
  await expect(page.getByRole('timer')).toBeVisible();
  await expectNoViolations(page, 'active workout with rest timer');

  await page
    .getByRole('button', { name: /^Opciones de la serie 1/ })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoViolations(page, 'set options sheet');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Opciones de Press de banca' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoViolations(page, 'exercise options sheet');
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: /Añadir ejercicio/ }).click();
  await expect(page.getByRole('searchbox')).toBeVisible();
  await expectNoViolations(page, 'exercise picker');
  await page.goBack();

  await page.getByRole('button', { name: 'Terminar' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expectNoViolations(page, 'finish sheet');
});

test('can be used with the keyboard alone', async ({ page }) => {
  await page.goto('/');
  const settings = page.getByRole('link', { name: 'Ajustes' });
  await expect(settings).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(settings).toBeFocused();
  // Focus is visible (an outline is drawn).
  const outline = await settings.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');

  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();
  const lb = page
    .getByRole('group', { name: 'Unidad de peso' })
    .getByRole('button', { name: 'lb' });
  await lb.focus();
  await page.keyboard.press('Enter');
  await expect(lb).toHaveAttribute('aria-pressed', 'true');

  // Bottom sheets trap focus and close with Escape.
  await page.goto('/');
  await page.getByRole('button', { name: /Empezar entrenamiento/ }).press('Enter');
  await page.getByRole('button', { name: 'Terminar' }).press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('disables transitions', async ({ page }) => {
    await page.goto('/');
    const duration = await page
      .getByRole('button', { name: /Empezar entrenamiento/ })
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(parseFloat(duration)).toBeLessThan(0.01);
  });
});
