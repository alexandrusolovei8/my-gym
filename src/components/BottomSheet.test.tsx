import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { BottomSheet } from './BottomSheet';

function Harness() {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Abrir
      </button>
      <BottomSheet open={open} title="Opciones" onClose={close}>
        <button type="button">Primera</button>
        <button type="button">Última</button>
      </BottomSheet>
    </>
  );
}

describe('BottomSheet', () => {
  const root = document.documentElement;

  it('keeps keyboard focus inside and stops the page from scrolling', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Abrir' });
    await user.click(opener);

    const first = screen.getByRole('button', { name: 'Primera' });
    const last = screen.getByRole('button', { name: 'Última' });
    expect(first).toHaveFocus();
    expect(root.style.overflow).toBe('hidden');

    await user.tab();
    expect(last).toHaveFocus();
    await user.tab();
    expect(first).toHaveFocus();
    await user.tab({ shift: true });
    expect(last).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
    expect(root.style.overflow).toBe('');
  });

  it('is limited in height and scrolls its own content', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Abrir' }));

    expect(screen.getByRole('dialog')).toHaveClass('max-h-[85dvh]', 'overflow-y-auto');
  });
});
