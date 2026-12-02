import { ensurePersistentStorage, resetPersistentStorageRequest } from './persistence';

describe('ensurePersistentStorage', () => {
  beforeEach(() => {
    resetPersistentStorageRequest();
  });

  it('reports unsupported browsers', async () => {
    await expect(ensurePersistentStorage({})).resolves.toBe('unsupported');
  });

  it('does not ask again when already persisted', async () => {
    const storage = { persisted: vi.fn(() => Promise.resolve(true)), persist: vi.fn() };
    await expect(ensurePersistentStorage(storage)).resolves.toBe('granted');
    expect(storage.persist).not.toHaveBeenCalled();
  });

  it('asks and reports the answer', async () => {
    const storage = {
      persisted: vi.fn(() => Promise.resolve(false)),
      persist: vi.fn(() => Promise.resolve(false)),
    };
    await expect(ensurePersistentStorage(storage)).resolves.toBe('denied');
  });

  it('asks only once per session', async () => {
    const storage = {
      persisted: vi.fn(() => Promise.resolve(false)),
      persist: vi.fn(() => Promise.resolve(true)),
    };
    await ensurePersistentStorage(storage);
    await ensurePersistentStorage(storage);
    expect(storage.persist).toHaveBeenCalledOnce();
  });

  it('treats errors as denied', async () => {
    const storage = {
      persisted: vi.fn(() => Promise.reject(new Error('boom'))),
      persist: vi.fn(),
    };
    await expect(ensurePersistentStorage(storage)).resolves.toBe('denied');
  });
});
