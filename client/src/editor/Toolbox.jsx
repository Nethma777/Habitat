import { useState } from 'react';
import { ART } from '../art/stickers.jsx';
import DraftText from '../sections/DraftText.jsx';
import { newId } from './newId.js';
import { createSection, PAGE_WIDTH } from './page.js';

const PAPERS = [['dotted', 'Dotted'], ['lined', 'Lined'], ['grid', 'Grid'], ['plain', 'Plain']];
const COLOURS = [['#FBFAFC', 'White'], ['#F6F8F4', 'Sage'], ['#FFF4F7', 'Blush'], ['#F1F5FC', 'Sky']];
const DROP_Y = 420;

const place = (kind, asset, width, height, content = {}) => ({
  type: 'decoration/add',
  decoration: { id: newId(), kind, asset, x: (PAGE_WIDTH - width) / 2, y: DROP_Y - height / 2, width, height, angle: 0, content },
});

// What would be lost with a section. Habits lose nothing, because their history lives elsewhere.
function lossOf({ type, content }) {
  if (type === 'writing' && content.text.trim()) return 'writing';
  if (type === 'goals' && content.items.length) return 'goals';
  return null;
}

function ArtButtons({ kind, onAction }) {
  return (
    <div className={`art-grid art-${kind}`}>
      {Object.entries(ART)
        .filter(([, art]) => art.kind === kind)
        .map(([asset, { name, width, height, Picture }]) => (
          <button type="button" key={asset} aria-label={`Add ${name}`} title={name} onClick={() => onAction(place(kind, asset, width, height))}>
            <Picture />
          </button>
        ))}
    </div>
  );
}

function Choices({ legend, name, options, value, onPick, swatch }) {
  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      {options.map(([id, label]) => (
        <label key={id}>
          <input type="radio" name={name} checked={value === id} onChange={() => onPick(id)} />
          {swatch && <span className="swatch" style={{ background: id }} aria-hidden="true" />}
          {label}
        </label>
      ))}
    </fieldset>
  );
}

function SectionRow({ section, index, count, onAction }) {
  const [asking, setAsking] = useState(false);
  const { id, title, width } = section;
  const loss = lossOf(section);
  const remove = () => onAction({ type: 'section/remove', id });
  const question = `Remove ${title} and its ${loss}?`;
  const other = width === 'full' ? 'half' : 'full';
  return (
    <li className="section-row">
      <DraftText
        wholeOnly
        aria-label={`Name of ${title}`}
        value={title}
        onCommit={(text) => {
          const next = text.trim();
          if (!next) return title;
          onAction({ type: 'section/update', id, changes: { title: next } });
          return next;
        }}
      />
      <div className="section-buttons">
        <button type="button" aria-label={`Move ${title} up`} disabled={index === 0} onClick={() => onAction({ type: 'section/move', id, toIndex: index - 1 })}>Up</button>
        <button type="button" aria-label={`Move ${title} down`} disabled={index === count - 1} onClick={() => onAction({ type: 'section/move', id, toIndex: index + 1 })}>Down</button>
        <button type="button" aria-label={`Make ${title} ${other} width`} onClick={() => onAction({ type: 'section/update', id, changes: { width: other } })}>
          {other === 'full' ? 'Full width' : 'Half width'}
        </button>
        <button type="button" aria-label={`Remove ${title}`} onClick={() => (loss ? setAsking(true) : remove())}>Remove</button>
      </div>
      {asking && (
        <div role="dialog" aria-label={question} className="ask" onKeyDown={(e) => e.key === 'Escape' && setAsking(false)}>
          <p>{question}</p>
          <button type="button" autoFocus onClick={() => setAsking(false)}>Keep</button>
          <button type="button" onClick={remove}>Remove</button>
        </div>
      )}
    </li>
  );
}

// Development only, to check speed on a very busy page.
function CrowdButton({ onAction }) {
  const crowd = () => {
    const stickers = Object.entries(ART).filter(([, art]) => art.kind === 'sticker');
    for (let i = 0; i < 100; i += 1) {
      const [asset, { width, height }] = stickers[i % stickers.length];
      const { decoration } = place('sticker', asset, width * 0.7, height * 0.7);
      onAction({ type: 'decoration/add', decoration: { ...decoration, x: (i % 10) * 76, y: 40 + Math.floor(i / 10) * 104, angle: (i * 37) % 360 } });
    }
  };
  return <button type="button" onClick={crowd}>Add 100 decorations</button>;
}

export default function Toolbox({ page, onAction }) {
  const style = (changes) => onAction({ type: 'page/style', changes });
  const addSection = (type) => onAction({ type: 'section/add', section: createSection(type, newId()) });
  return (
    <aside className="panel toolbox" aria-label="Decorating tools">
      <h2>Stickers</h2>
      <ArtButtons kind="sticker" onAction={onAction} />
      <h2>Tape</h2>
      <ArtButtons kind="tape" onAction={onAction} />
      <h2>Notes</h2>
      <div className="button-pair">
        <button type="button" aria-label="Add sticky note" onClick={() => onAction(place('note', 'note', 230, 120, { text: 'New note' }))}>Sticky note</button>
        <button type="button" aria-label="Add label" onClick={() => onAction(place('label', 'label', 200, 54, { text: 'New label' }))}>Label</button>
      </div>
      <h2>Paper</h2>
      <Choices legend="Pattern" name="paper" options={PAPERS} value={page.style.paper} onPick={(paper) => style({ paper })} />
      <Choices legend="Colour" name="paper-colour" options={COLOURS} value={page.style.paperColor} onPick={(paperColor) => style({ paperColor })} swatch />
      <h2>Sections</h2>
      <ol className="section-list">
        {page.sections.map((section, index) => (
          <SectionRow key={section.id} section={section} index={index} count={page.sections.length} onAction={onAction} />
        ))}
      </ol>
      <div className="button-pair">
        <button type="button" aria-label="Add writing" onClick={() => addSection('writing')}>Add writing</button>
        <button type="button" onClick={() => addSection('goals')}>Add goals</button>
        <button type="button" onClick={() => addSection('habits')}>Add habits</button>
      </div>
      {import.meta.env.DEV && <CrowdButton onAction={onAction} />}
    </aside>
  );
}
