import { createContext, useContext, useEffect, useRef } from 'react';

// Inside the sheet, a page's header shows the way back (under its title) and no share button.
const SheetCtx = createContext(null);
export const useInSheet = () => useContext(SheetCtx);

// Parallels' longer pages (the ? menu's, and a writer's choices) open in a sheet from the right, over the desk,
// which stays exactly as it was underneath, dimmed. The way back names the passage you came from; the dimmed
// desk, × and Esc go back too.
export default function GpSheet({ back, onClose, children }) {
  const sheet = useRef(null);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    sheet.current?.focus();
    return () => removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="gp-sheet-wrap">
      <button type="button" className="gp-sheet-dim" aria-label={`Back to ${back?.label ?? 'the passage'}`} onClick={onClose} />
      <aside className="gp-sheet" ref={sheet} tabIndex={-1} aria-label="More about Parallels">
        <SheetCtx.Provider value={{ back }}>{children}</SheetCtx.Provider>
      </aside>
    </div>
  );
}
