const LOOK_MS = 100;

/** Calls `look` when the page scrolls or resizes, and regularly for changes without an event, such as a late web font. */
export function followLayout(look: () => void): () => void {
  window.addEventListener('resize', look);
  window.addEventListener('scroll', look, true);
  const timer = setInterval(look, LOOK_MS);
  return () => {
    window.removeEventListener('resize', look);
    window.removeEventListener('scroll', look, true);
    clearInterval(timer);
  };
}
