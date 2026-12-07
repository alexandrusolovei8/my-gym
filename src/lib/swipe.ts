/** Horizontal distance (px) before a drag counts as a swipe rather than a tap. */
export const SWIPE_START_PX = 12;
/** How far left (px) a row must be dragged to delete it on release. */
export const SWIPE_DELETE_PX = 96;

export type SwipeIntent = 'undecided' | 'swipe' | 'scroll';

/**
 * Decides, from the movement so far, whether the gesture is a horizontal swipe
 * on the row or a vertical scroll of the page.
 */
export function swipeIntent(dx: number, dy: number): SwipeIntent {
  if (Math.abs(dx) < SWIPE_START_PX && Math.abs(dy) < SWIPE_START_PX) return 'undecided';
  return Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'scroll';
}

/** Row offset while dragging: only to the left, with resistance past the threshold. */
export function swipeOffset(dx: number): number {
  if (dx >= 0) return 0;
  const distance = -dx;
  if (distance <= SWIPE_DELETE_PX) return -distance;
  return -(SWIPE_DELETE_PX + (distance - SWIPE_DELETE_PX) * 0.3);
}

export const shouldDeleteOnRelease = (dx: number): boolean => dx <= -SWIPE_DELETE_PX;
