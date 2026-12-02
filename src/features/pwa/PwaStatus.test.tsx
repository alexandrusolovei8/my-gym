import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useToastStore } from '@/components/toastStore';
import { pwaStub } from '@/tests/pwaRegisterStub';
import { PwaStatus } from './PwaStatus';

describe('PwaStatus', () => {
  beforeEach(() => {
    pwaStub.needRefresh = false;
    pwaStub.offlineReady = false;
    pwaStub.updateServiceWorker.mockClear();
    useToastStore.setState({ toast: null });
  });

  it('renders nothing when there is no update', () => {
    const { container } = render(<PwaStatus />);
    expect(container).toBeEmptyDOMElement();
  });

  it('asks before updating and reloads only when the user accepts', async () => {
    pwaStub.needRefresh = true;
    render(<PwaStatus />);

    expect(screen.getByRole('alert')).toHaveTextContent('Nueva versión disponible');
    expect(pwaStub.updateServiceWorker).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
    expect(pwaStub.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('can postpone the update', async () => {
    pwaStub.needRefresh = true;
    render(<PwaStatus />);
    await userEvent.click(screen.getByRole('button', { name: 'Más tarde' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('announces once that the app works offline', () => {
    pwaStub.offlineReady = true;
    render(<PwaStatus />);
    expect(useToastStore.getState().toast?.message).toBe('Lista para usar sin conexión');
  });
});
