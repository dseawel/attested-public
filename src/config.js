// Site-wide settings you may want to change without touching components.

// The public code, linked from About and from Help improve Parallels.
export const REPO_URL = 'https://github.com/dseawel/attested-public';

// The Google Form for suggestions. Paste the form's share link here
// (Send → link icon, e.g. https://forms.gle/AbCdEf123). Until it's set, the
// suggestion links say so instead of pointing nowhere.
export const SUGGEST_URL = 'https://forms.gle/bMKeo1b4BadWjZBa8';

// The same form at its full address: a short forms.gle link can't carry answers. FEEDBACK_FIELDS are the form's own
// ids for its Passage, Authorship order, Page link and What's on your mind? questions. If a question is deleted and
// made again its id changes: the form's ⋮ menu > Pre-fill form gives a link with the new ones.
export const FEEDBACK_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfBycNI-dLnjWX4z2aEXc6BhaNYRaAx_snyELiHZtbrJWc47w/viewform';
export const FEEDBACK_FIELDS = { passage: 'entry.303991670', order: 'entry.325834633', page: 'entry.1413733816', note: 'entry.576125692' };

// Every address the site answers at. Each uses real paths (/mark/1), which Cloudflare's page counts need: they
// ignore anything after a #.
export const HOSTS = ['attested.study', 'attestedbible.com'];

// The site's public address, for links in search results and previews.
export const SITE = 'https://attested.study';
