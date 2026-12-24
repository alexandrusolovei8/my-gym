import { guard } from './guard';
import { useToastStore } from './toastStore';

describe('guard', () => {
  beforeEach(() => {
    useToastStore.setState({ toast: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stays quiet when the write succeeds', async () => {
    await guard(Promise.resolve());

    expect(useToastStore.getState().toast).toBeNull();
  });

  it('turns a failed write into an error toast', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await guard(Promise.reject(new Error('quota exceeded')), 'No se pudo guardar');

    expect(useToastStore.getState().toast).toMatchObject({
      message: 'No se pudo guardar',
      tone: 'error',
    });
    expect(log).toHaveBeenCalledOnce();
  });
});
