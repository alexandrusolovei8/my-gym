import { shouldDeleteOnRelease, SWIPE_DELETE_PX, swipeIntent, swipeOffset } from './swipe';

describe('swipe to delete', () => {
  it('waits for enough movement before deciding', () => {
    expect(swipeIntent(5, 3)).toBe('undecided');
    expect(swipeIntent(-20, 4)).toBe('swipe');
    expect(swipeIntent(6, 30)).toBe('scroll');
  });

  it('only moves left, with resistance past the threshold', () => {
    expect(swipeOffset(40)).toBe(0);
    expect(swipeOffset(-50)).toBe(-50);
    expect(swipeOffset(-SWIPE_DELETE_PX - 100)).toBe(-(SWIPE_DELETE_PX + 30));
  });

  it('deletes only when released past the threshold', () => {
    expect(shouldDeleteOnRelease(-SWIPE_DELETE_PX)).toBe(true);
    expect(shouldDeleteOnRelease(-SWIPE_DELETE_PX + 1)).toBe(false);
    expect(shouldDeleteOnRelease(200)).toBe(false);
  });
});
