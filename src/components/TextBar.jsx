import BookPicker from './BookPicker.jsx';
import HowLink from './HowLink.jsx';
import BsbLink from './BsbLink.jsx';
import IlinToggle from './IlinToggle.jsx';
import { BOOKS } from '../data/books.js';

// The reader's controls: the book picker (every book and chapter, with search inside it) and the
// explainer. After you scroll (wider screens), they fold into one line.
export default function TextBar({ route, go, how = true, search = true, folded = false, interlinear = null, setInterlinear }) {
  const book = route.book ?? BOOKS[1];
  if (folded) {
    return (
      <>
        <div className="bar-fold text-fold">
          <BookPicker book={book} chapter={route.chapter ?? 1} go={go} compact search={search} />
          {how && <div id="bar-lang" className="bar-lang" />}
        </div>
        {/* Wider screens, once you scroll: the chapter's reading controls move up here (see the chapter header). */}
        {how && <div id="bar-reading" className="bar-reading" />}
        {how && <HowLink on={route.about} />}
        {how && (interlinear != null
          ? <IlinToggle className="bar-bsb" checked={interlinear} onChange={setInterlinear} />
          : <BsbLink className="bar-bsb" />)}
      </>
    );
  }
  return (
    <>
      <nav className="nav" aria-label="Choose a passage">
        {/* Every book, both testaments, on shelves; then its chapters. */}
        <BookPicker book={book} chapter={route.chapter ?? 1} go={go} search={search} />
        {/* Computers: the reading language, by the search (filled from the chapter header). */}
        {how && <div id="bar-lang" className="bar-lang" />}
      </nav>
        {/* Wider screens, once you scroll: the chapter's reading controls move up here (see the chapter header). */}
        {how && <div id="bar-reading" className="bar-reading" />}
      {how && <HowLink on={route.about} />}
      {how && (interlinear != null
          ? <IlinToggle className="bar-bsb" checked={interlinear} onChange={setInterlinear} />
          : <BsbLink className="bar-bsb" />)}
    </>
  );
}
