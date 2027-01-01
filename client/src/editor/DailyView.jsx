import { sceneOf } from '../art/scenes.jsx';
import { lookOf } from '../theme/looks.js';
import Section from '../sections/Section.jsx';

// One easy column for a phone. Placed decorations are only in Page view.
export default function DailyView({ page, tracking, goalMonth, today, onToggle, onSectionChange }) {
  const { Top } = sceneOf(page.style.theme);
  return (
    <article className={`daily paper-${page.style.paper}`} style={lookOf(page.style)}>
      <Top />
      <h1 className="page-title">{page.title}</h1>
      {page.sections.map((section) => (
        <Section
          key={section.id}
          section={section}
          tracking={tracking}
          goalMonth={goalMonth}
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
