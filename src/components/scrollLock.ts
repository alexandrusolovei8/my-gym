let locks = 0;
let previousOverflow = '';

/** Stops the page behind a modal from scrolling. Returns the matching unlock. */
export function lockScroll(): () => void {
  const { style } = document.documentElement;
  if (locks === 0) {
    previousOverflow = style.overflow;
    style.overflow = 'hidden';
  }
  locks++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks--;
    if (locks === 0) style.overflow = previousOverflow;
  };
}
