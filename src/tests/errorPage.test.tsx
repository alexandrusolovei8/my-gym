import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { strings } from '@/lib/strings';
import { renderApp, resetAppDatabase } from './renderApp';

describe('error page', () => {
  beforeEach(async () => {
    await resetAppDatabase();
  });

  it('shows a friendly 404 with a way back home for an unknown address', async () => {
    const { user, router } = renderApp('/does-not-exist');

    expect(
      await screen.findByRole('heading', { name: strings.errors.notFoundTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Versión /)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: strings.errors.goHome }));
    expect(router.state.location.pathname).toBe('/');
  });
});
