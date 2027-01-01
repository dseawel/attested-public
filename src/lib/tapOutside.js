// A tap (or click) outside an open panel only closes it: the word, link or button under the tap doesn't also act.
// Listens for the click itself, not the press, so scrolling the page with a panel open doesn't close it.
// letThrough: targets that close the panel AND still act (a neighbouring pill: tapping it opens that one instead).
export function closeOnTapOutside(isInside, close, letThrough) {
  const onClick = (e) => {
    if (isInside(e.target)) return;
    close();
    if (letThrough?.(e.target)) return;
    e.stopPropagation();
    e.preventDefault();
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}
