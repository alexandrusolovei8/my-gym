import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { shouldDeleteOnRelease, swipeIntent, swipeOffset, type SwipeIntent } from '@/lib/swipe';

interface Gesture {
  pointerId: number;
  startX: number;
  startY: number;
  intent: SwipeIntent;
}

/**
 * Swipe a row to the left to delete it (touch or mouse). Taps on the row's
 * buttons keep working: a click right after a swipe is swallowed.
 */
export function useSwipeToDelete(onDelete: () => void) {
  const gesture = useRef<Gesture | null>(null);
  const swallowClick = useRef(false);
  const [offset, setOffset] = useState(0);

  const reset = () => {
    gesture.current = null;
    setOffset(0);
  };

  return {
    offset,
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        swallowClick.current = false;
        gesture.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          intent: 'undecided',
        };
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const current = gesture.current;
        if (current?.pointerId !== event.pointerId) return;
        const dx = event.clientX - current.startX;
        const dy = event.clientY - current.startY;
        if (current.intent === 'undecided') {
          current.intent = swipeIntent(dx, dy);
          if (current.intent === 'swipe') event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (current.intent === 'swipe') setOffset(swipeOffset(dx));
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => {
        const current = gesture.current;
        if (current?.pointerId !== event.pointerId) return;
        if (current.intent === 'swipe') {
          swallowClick.current = true;
          if (shouldDeleteOnRelease(event.clientX - current.startX)) onDelete();
        }
        reset();
      },
      onPointerCancel: reset,
      onClickCapture: (event: MouseEvent<HTMLElement>) => {
        if (!swallowClick.current) return;
        swallowClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
    },
  };
}
