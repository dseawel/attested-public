import { feedbackAnswers, feedbackUrl } from '../lib/feedback.js';

// The quiet way to disagree with a match, beside the passage's title: opens the feedback form with the passage, order
// and page filled in. Where the row is short of room it says just "See it differently?".
export default function MatchFeedback({ passage, order, writer }) {
  const link = { href: feedbackUrl(feedbackAnswers(passage, order, writer)), target: '_blank', rel: 'noopener' };
  return (
    <span className="mf">
      <span className="mf-long">See this match differently? <a {...link} aria-label={`Tell us about ${passage.title} (opens a short form)`}>Tell us</a></span>
      <a className="mf-short" {...link} aria-label={`See ${passage.title} differently? Tell us (opens a short form)`}>See it differently?</a>
    </span>
  );
}
