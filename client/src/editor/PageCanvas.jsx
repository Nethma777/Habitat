import { useLayoutEffect, useRef, useState } from 'react';
import { sceneOf } from '../art/scenes.jsx';
import { formatLongDay } from '../tracking/tracking.js';
import Section from '../sections/Section.jsx';
import { lookOf, paperClass } from '../theme/looks.js';
import { heightFor, PAGE_MIN_HEIGHT, PAGE_WIDTH } from './page.js';

// The page keeps its own 800-unit size and is scaled as a whole, so saved positions always match.
export default function PageCanvas({ page, tracking, goalMonth, calendar, date, today, still, scale = 1, onToggle, onSectionChange, onHeight, children }) {
  const { Top, Bottom } = sceneOf(page.style.theme);
  const sheet = useRef(null);
  const [height, setHeight] = useState(PAGE_MIN_HEIGHT);

  useLayoutEffect(() => {
    const measure = () => {
      const next = Math.max(PAGE_MIN_HEIGHT, sheet.current.offsetHeight);
      setHeight(next);
      onHeight?.(next);
    };
    measure();
    if (!window.ResizeObserver) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(sheet.current);
    return () => observer.disconnect();
  }, [onHeight]);

  return (
    <div className="sheet-space" style={{ width: PAGE_WIDTH * scale, height: height * scale }}>
      <article
        ref={sheet}
        className={`paper ${paperClass(page.style)}`}
        style={{ ...lookOf(page.style), minHeight: heightFor(page.decorations), transform: `scale(${scale})` }}
      >
        <Top />
        {Bottom && <Bottom />}
        <h1 className="page-title">{page.title}</h1>
        {date && <p className="page-date">{formatLongDay(date)} {date.slice(0, 4)}</p>}
        <div className="sections">
          {page.sections.map((section) => (
            <Section
              key={section.id}
              section={section}
              tracking={tracking}
              goalMonth={goalMonth}
              calendar={calendar}
              today={today}
              still={still}
              onToggle={onToggle}
              onChange={(changes) => onSectionChange(section.id, changes)}
            />
          ))}
        </div>
        {children}
      </article>
    </div>
  );
}
