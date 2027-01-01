import { FEEDBACK_FIELDS, FEEDBACK_FORM } from '../config.js';
import { GOSPELS } from '../data/gospels.js';
import { shareUrl } from './share.js';

// "See this match differently? Tell us": the feedback form, with where the reader was already filled in.
export const feedbackAnswers = (passage, order, writer) => ({
  passage: `${passage.title} (${Object.entries(passage.refs).map(([g, r]) => (passage.n.startsWith('k') ? r : `${GOSPELS[g].name} ${r}`)).join(', ')})`,
  order: `${order.label}, authoring ${GOSPELS[writer].name}`,
  page: shareUrl({ tool: 'parallels', passage: passage.n, writer }),
});
export function feedbackUrl(answers) {
  const q = new URLSearchParams({ usp: 'pp_url' });
  for (const [k, v] of Object.entries(answers)) if (FEEDBACK_FIELDS[k]) q.set(FEEDBACK_FIELDS[k], v);
  return `${FEEDBACK_FORM}?${q}`;
}
