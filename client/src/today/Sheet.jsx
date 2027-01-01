import { sceneOf } from '../art/scenes.jsx';
import { lookOf, paperClass, themeStyle } from '../theme/looks.js';

// The paper of Today and Progress. It wears the look of the newest journal.
export default function Sheet({ journals, children }) {
  const style = themeStyle(journals.find((journal) => !journal.isArchived)?.theme ?? 'bouquet');
  const { Top, Bottom } = sceneOf(style.theme);
  return (
    <main className="today">
      <div className={`today-sheet ${paperClass(style)}${Bottom ? ' has-foot' : ''} scene-${style.theme}`} style={lookOf(style)}>
        <Top />
        {Bottom && <Bottom />}
        {children}
      </div>
    </main>
  );
}
