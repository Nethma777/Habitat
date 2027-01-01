import { useEffect, useState } from 'react';
import { api } from '../accounts/api.js';
import { NOTES } from '../art/notes.js';
import { findArt } from '../art/search.js';
import { ART } from '../art/stickers.jsx';
import DraftText from '../sections/DraftText.jsx';
import { PROMPTS } from '../sections/prompts.js';
import { wordsOf } from '../sections/writing.js';
import { newId } from './newId.js';
import { COLOUR_THEMES, lookOf, PAGE_FONTS, PAPERS, papersFor, THEMES, themeStyle, TITLE_FONTS } from '../theme/looks.js';
import Icon from './icons.jsx';
import { PHOTO_TYPES, sendPhoto, spaceWords } from './photos.js';
import { createSection, PAGE_WIDTH } from './page.js';

const DROP_Y = 420;

const place = (kind, asset, width, height, content = {}) => ({
  type: 'decoration/add',
  decoration: { id: newId(), kind, asset, x: (PAGE_WIDTH - width) / 2, y: DROP_Y - height / 2, width, height, angle: 0, content },
});

// What would be lost with a section. Habits lose nothing, because their history lives elsewhere.
function lossOf({ type, content }) {
  if (type === 'writing' && wordsOf(content)) return 'writing';
  if (type === 'goals' && content.items.length) return 'goals';
  return null;
}

function ArtButtons({ kind, onAction }) {
  const [wanted, setWanted] = useState('');
  const items = findArt(kind, wanted);
  const groups = [...new Set(items.map(([, art]) => art.group))];
  const list = groups.map((group) => (
    <div key={group}>
      {groups.length > 1 && <h3>{group}</h3>}
      <div className={`art-grid art-${kind} group-${group.toLowerCase()}`}>
        {items
          .filter(([, art]) => art.group === group)
          .map(([asset, { name, width, height, Picture }]) => (
            <button type="button" key={asset} aria-label={`Add ${name}`} title={name} onClick={() => onAction(place(kind, asset, width, height))}>
              <Picture />
            </button>
          ))}
      </div>
    </div>
  ));
  const names = { sticker: 'stickers', tape: 'tape', piece: 'extras' }[kind];
  return (
    <>
      <label className="art-search">
        <Icon name="search" />
        <input type="search" aria-label={`Search ${names}`} placeholder={`Search ${names}`} value={wanted} onChange={(event) => setWanted(event.target.value)} />
      </label>
      <p className="sr-only" aria-live="polite">{wanted.trim() && `${items.length} found`}</p>
      {items.length ? list : <p>Nothing called "{wanted.trim()}". Try another word, like {{ sticker: 'flower, coffee or night', tape: 'dots, hearts or blue', piece: 'torn, line or good' }[kind]}.</p>}
    </>
  );
}

function NoteButtons({ onAction }) {
  return (
    <div className="note-grid">
      {Object.entries(NOTES).map(([asset, { name, width, height }]) => (
        <button type="button" key={asset} aria-label={`Add ${name}`} onClick={() => onAction(place('note', asset, width, height, { text: 'New note' }))}>
          <span className={`decoration-note art-is-${asset}`} aria-hidden="true"><span className="decoration-words" /></span>
          {name}
        </button>
      ))}
      <button type="button" aria-label="Add label" onClick={() => onAction(place('label', 'label', 200, 54, { text: 'New label' }))}>
        <span className="decoration-label" aria-hidden="true"><span className="decoration-words" /></span>
        Label
      </button>
    </div>
  );
}

function PhotoPicker({ onAction }) {
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [space, setSpace] = useState(null);
  useEffect(() => {
    let isOpen = true;
    api('GET', '/photos').then((answer) => isOpen && setSpace(answer?.space ?? null), () => {}); // without an answer, adding a photo still says what is wrong
    return () => { isOpen = false; };
  }, []);
  const choose = async (event) => {
    const input = event.target;
    const [file] = input.files;
    if (!file) return;
    setProblem(null);
    setBusy(true);
    try {
      const { photo: { id, width, height }, space: left } = await sendPhoto(file);
      setSpace(left);
      const shown = 240;
      onAction(place('photo', 'polaroid', shown, Math.round((shown * height) / width) + 34, { photoId: id, text: '' }));
    } catch (error) {
      setProblem(error.message);
    } finally {
      setBusy(false);
      input.value = ''; // so the same photo can be chosen again
    }
  };
  return (
    <>
      <label className="photo-pick">
        {busy ? 'Adding your photo' : 'Choose a photo'}
        <input type="file" accept={PHOTO_TYPES} aria-label="Choose a photo" disabled={busy} onChange={choose} />
      </label>
      {problem && <p role="alert" className="problem">{problem}</p>}
      {space && <PhotoSpace space={space} />}
      <p className="small">Only you can see your photos. Hidden details, like where a photo was taken, are removed.</p>
      <p className="small">Select a photo on the page to change its frame or add a caption.</p>
    </>
  );
}

function PhotoSpace({ space }) {
  const { words, isNearlyFull } = spaceWords(space);
  return (
    <div className="photo-space">
      <div className="goal-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (space.used / space.limit) * 100)}%` }} /></div>
      <p className="small">{words}</p>
      {isNearlyFull && <p role="status">Your photo space is nearly full. Delete photos or pages you no longer need. The space comes back after a week.</p>}
    </div>
  );
}

// Each option: [id, label, style for the label, colours to show]
function Choices({ legend, name, options, value, onPick }) {
  return (
    <fieldset className={`choices choices-${name}`}>
      <legend>{legend}</legend>
      {options.map(([id, label, style, colours]) => (
        <label key={id}>
          <input type="radio" name={name} checked={value === id} onChange={() => onPick(id)} />
          {colours && (
            <span className="swatches" aria-hidden="true">
              {colours.map((colour) => <span key={colour} className="swatch" style={{ background: colour }} />)}
            </span>
          )}
          {name === 'paper' && <span className={`paper-sample paper-${id}`} aria-hidden="true" />}
          <span style={style}>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

const inFont = ([id, { name, family, size, weight }]) => [id, name, { fontFamily: family, fontWeight: weight, fontSize: `${1.25 * size}em`, lineHeight: 1.2 }];

function Look({ style, onAction }) {
  const pick = (key) => (id) => onAction({ type: 'page/style', changes: { [key]: id } });
  const theme = Object.hasOwn(THEMES, style.theme ?? '') ? style.theme : 'bouquet';
  const themes = Object.entries(THEMES).map(([id, { name, paperColor, colours }]) => [id, name, undefined, [paperColor, colours.washA, colours.title]]);
  const own = theme === 'bouquet' ? [] : [['own', 'Theme colours', undefined, [THEMES[theme].colours.title, THEMES[theme].colours.washA, THEMES[theme].colours.washB]]];
  const colours = Object.entries(COLOUR_THEMES).map(([id, { name, title, washA, washB }]) => [id, name, undefined, [title, washA, washB]]);
  return (
    <>
      <Choices legend="Theme" name="theme" options={themes} value={theme} onPick={(id) => onAction({ type: 'page/style', changes: themeStyle(id) })} />
      {!THEMES[theme].isDark && <Choices legend="Colours" name="colours" options={[...own, ...colours]} value={style.colours ?? (own.length ? 'own' : 'bluebell')} onPick={pick('colours')} />}
      <Choices legend="Title lettering" name="title-font" options={Object.entries(TITLE_FONTS).map(inFont)} value={style.titleFont ?? 'letter'} onPick={pick('titleFont')} />
      <Choices legend="Writing" name="page-font" options={Object.entries(PAGE_FONTS).map(inFont)} value={style.pageFont ?? 'print'} onPick={pick('pageFont')} />
      <Choices legend="Paper pattern" name="paper" options={PAPERS} value={style.paper} onPick={pick('paper')} />
      <Choices legend="Paper colour" name="paper-colour" options={papersFor(theme).map(([id, name]) => [id, name, undefined, [id]])} value={lookOf(style)['--paper']} onPick={pick('paperColor')} />
    </>
  );
}

function SectionRow({ section, habits, index, count, onAction }) {
  const [asking, setAsking] = useState(false);
  const { id, title, width } = section;
  const loss = lossOf(section);
  const remove = () => onAction({ type: 'section/remove', id });
  const question = `Remove ${title} and its ${loss}?`;
  const other = width === 'full' ? 'half' : 'full';
  const act = (label, icon, onClick, disabled = false) => (
    <button type="button" className="icon-button" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
  return (
    <li className="section-row">
      <div className="section-line">
        <Icon name={section.type} />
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
        {act(`Move ${title} up`, 'up', () => onAction({ type: 'section/move', id, toIndex: index - 1 }), index === 0)}
        {act(`Move ${title} down`, 'down', () => onAction({ type: 'section/move', id, toIndex: index + 1 }), index === count - 1)}
        {act(`Make ${title} ${other} width`, other === 'full' ? 'widen' : 'narrow', () => onAction({ type: 'section/update', id, changes: { width: other } }))}
        {act(`Remove ${title}`, 'remove', () => (loss ? setAsking(true) : remove()))}
      </div>
      {section.type === 'habits' && habits.length > 0 && <HabitChoices section={section} habits={habits} onAction={onAction} />}
      {section.type === 'writing' && section.content.prompt === undefined && (
        <button type="button" className="section-extra" aria-label={`Add a question to ${title}`} onClick={() => onAction({ type: 'section/update', id, changes: { content: { ...section.content, prompt: PROMPTS[index % PROMPTS.length] } } })}>Add a question</button>
      )}
      {section.type === 'heatmap' && <MapChoices section={section} habits={habits} onAction={onAction} />}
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

// Which habits a section shows. An empty list means all of them, so a new habit appears by itself.
function HabitChoices({ section: { id, title, content }, habits, onAction }) {
  const active = habits.filter((habit) => !habit.isArchived);
  const all = active.map((habit) => String(habit.id));
  const known = content.habitIds.filter((habitId) => all.includes(habitId));
  const chosen = known.length ? known : all;
  const switchOne = (habitId) => {
    const next = all.filter((other) => (other === habitId ? !chosen.includes(other) : chosen.includes(other)));
    onAction({ type: 'section/update', id, changes: { content: { ...content, habitIds: next.length === all.length ? [] : next } } });
  };
  if (!active.length) return null;
  return (
    <details className="habit-choices">
      <summary>{chosen.length === all.length ? 'Shows all habits' : `Shows ${chosen.length} of ${all.length} habits`}</summary>
      <fieldset>
        <legend className="sr-only">Habits in {title}</legend>
        {active.map((habit) => {
          const on = chosen.includes(String(habit.id));
          return <label key={habit.id}><input type="checkbox" checked={on} disabled={on && chosen.length === 1} onChange={() => switchOne(String(habit.id))} />{habit.name}</label>;
        })}
      </fieldset>
    </details>
  );
}

// What a heat map shows, and for how long.
function MapChoices({ section: { id, title, content }, habits, onAction }) {
  const change = (key) => (event) => onAction({ type: 'section/update', id, changes: { content: { ...content, [key]: event.target.value } } });
  const isKnown = ['all', 'mood'].includes(content.show) || habits.some((habit) => String(habit.id) === content.show);
  return (
    <div className="map-choices">
      <select aria-label={`${title} shows`} value={isKnown ? content.show : 'all'} onChange={change('show')}>
        <option value="all">All habits</option>
        <option value="mood">Mood</option>
        {habits.map((habit) => <option key={habit.id} value={habit.id}>{habit.name}</option>)}
      </select>
      <select aria-label={`${title} covers`} value={content.period} onChange={change('period')}>
        <option value="month">A month</option>
        <option value="year">A year</option>
      </select>
    </div>
  );
}

const SECTION_NAMES = { writing: 'writing', goals: 'goals', habits: 'habits', heatmap: 'heat map' };
function Sections({ sections, habits, onAction }) {
  const add = (type) => onAction({ type: 'section/add', section: createSection(type, newId()) });
  return (
    <>
      <ol className="section-list">
        {sections.map((section, index) => (
          <SectionRow key={section.id} section={section} index={index} count={sections.length} habits={habits} onAction={onAction} />
        ))}
      </ol>
      <div className="add-row">
        {Object.entries(SECTION_NAMES).map(([type, name]) => (
          <button type="button" key={type} aria-label={`Add ${name}`} onClick={() => add(type)}>
            <Icon name="plus" />
            {name}
          </button>
        ))}
      </div>
    </>
  );
}

const TABS = ['Stickers', 'Tape', 'Photos', 'Notes', 'Extras', 'Look', 'Sections'];

export default function Toolbox({ page, habits = [], onAction }) {
  const [tab, setTab] = useState(TABS[0]);
  return (
    <aside className="toolbox" aria-label="Decorating tools">
      <div className="tool-tabs">
        {TABS.map((name) => (
          <button type="button" key={name} className={`tab-${name.toLowerCase()}`} aria-pressed={tab === name} onClick={() => setTab(name)}>
            <Icon name={name.toLowerCase()} />
            {name}
          </button>
        ))}
      </div>
      <div className="tool-body" key={tab}>
        {tab === 'Stickers' && <ArtButtons kind="sticker" onAction={onAction} />}
        {tab === 'Tape' && <ArtButtons kind="tape" onAction={onAction} />}
        {tab === 'Photos' && <PhotoPicker onAction={onAction} />}
        {tab === 'Notes' && <NoteButtons onAction={onAction} />}
        {tab === 'Extras' && <ArtButtons kind="piece" onAction={onAction} />}
        {tab === 'Look' && <Look style={page.style} onAction={onAction} />}
        {tab === 'Sections' && <Sections sections={page.sections} habits={habits} onAction={onAction} />}
        {import.meta.env.DEV && tab === 'Stickers' && <CrowdButton onAction={onAction} />}
      </div>
    </aside>
  );
}
