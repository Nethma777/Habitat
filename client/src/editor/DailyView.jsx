import { sceneOf } from '../art/scenes.jsx';
import { lookOf, paperClass } from '../theme/looks.js';
import { formatLongDay } from '../tracking/tracking.js';
import Section from '../sections/Section.jsx';

// One easy column for a phone. Placed decorations are only in Page view.
export default function DailyView({ page, tracking, goalMonth, calendar, date, today, onToggle, onSectionChange }) {
  const { Top } = sceneOf(page.style.theme);
  return (
    <article className={`daily ${paperClass(page.style)}`} style={lookOf(page.style)}>
      <Top />
      <h1 className="page-title">{page.title}</h1>
      {date && <p className="page-date">{formatLongDay(date)} {date.slice(0, 4)}</p>}
      {page.sections.map((section) => (
        <Section
          key={section.id}
          section={section}
          tracking={tracking}
          goalMonth={goalMonth}
          calendar={calendar}
          today={today}
          days={7}
          ahead={0}
          onToggle={onToggle}
          onChange={(changes) => onSectionChange(section.id, changes)}
        />
      ))}
    </article>
  );
}
