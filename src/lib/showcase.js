// A Parallels mark in the reader hands its passage to Parallels, which opens on a word already chosen. Kept in memory,
// and in session storage too where there is some, in case following the link reloads the page.
const KEY = 'attested:showcase';
let wanted = null;
export const wantShowcase = (n) => {
  wanted = n;
  try { if (n) sessionStorage.setItem(KEY, n); } catch { /* no storage here */ }
};
export const takeShowcase = () => {
  let n = wanted;
  wanted = null;
  try { n = n ?? sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch { /* no storage here */ }
  return n;
};
