// iOS raises the keyboard only for a focus made during the tap itself, and the search box doesn't exist yet when
// the tap opens it. So the tap focuses a stand-in box at once (up comes the keyboard), and the real box takes the
// focus, and the keyboard, as soon as it appears.
export function raiseKeyboard() {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const tmp = document.createElement('input');
  tmp.setAttribute('aria-hidden', 'true');
  tmp.tabIndex = -1;
  Object.assign(tmp.style, { position: 'fixed', top: '30%', left: '0', width: '1px', height: '1px', opacity: '0', fontSize: '16px', border: '0', padding: '0' });
  document.body.appendChild(tmp);
  tmp.focus({ preventScroll: true });
  const done = () => tmp.remove();
  tmp.addEventListener('blur', done, { once: true });
  setTimeout(done, 1500);
}
