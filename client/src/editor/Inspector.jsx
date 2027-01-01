import { FRAMES, NOTES } from '../art/notes.js';
import DraftText from '../sections/DraftText.jsx';
import { nameOf } from './DecorationLayer.jsx';
import { setWidth } from './geometry.js';
import Icon from './icons.jsx';
import { newId } from './newId.js';

function NumberField({ label, unit, value, onNumber }) {
  const shown = String(Math.round(value));
  return (
    <label className="field">
      <span>{label}</span>
      <DraftText
        wholeOnly
        type="number"
        aria-label={label}
        value={shown}
        onCommit={(text) => {
          const number = Number.parseInt(text, 10);
          return Number.isNaN(number) ? shown : String(onNumber(number));
        }}
      />
      <span aria-hidden="true">{unit}</span>
    </label>
  );
}

function Choice({ label, value, options, onPick }) {
  return (
    <label className="field field-pair">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onPick(e.target.value)}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

export default function Inspector({ decoration, onAction }) {
  const { id } = decoration;
  const update = (changes) => onAction({ type: 'decoration/update', id, changes });
  const { kind, asset, content } = decoration;
  const wordsLabel = { note: 'Text', label: 'Text', photo: 'Caption' }[kind];

  return (
    <section className="panel inspector" aria-label="Selected decoration" key={id}>
      <h2>{nameOf(decoration)}</h2>
      {wordsLabel && (
        <label className="field field-wide">
          <span>{wordsLabel}</span>
          <DraftText
            multiline
            rows={3}
            aria-label={wordsLabel}
            value={content.text}
            onCommit={(text) => update({ content: { ...content, text } })}
          />
        </label>
      )}
      {kind === 'photo' && asset !== 'polaroid' && content.text && <p className="small">The caption shows in the Instant photo frame.</p>}
      {kind === 'photo' && <Choice label="Frame" value={asset} options={Object.entries(FRAMES)} onPick={(next) => update({ asset: next })} />}
      {kind === 'note' && <Choice label="Style" value={asset} options={Object.entries(NOTES).map(([key, { name }]) => [key, name])} onPick={(next) => update({ asset: next })} />}
      <div className="number-pair">
      <NumberField
        label="Width"
        value={decoration.width}
        onNumber={(wanted) => {
          const { x, y, width, height } = setWidth(decoration, wanted);
          update({ x, y, width, height });
          return Math.round(width);
        }}
      />
      <NumberField
        label="Angle"
        unit="°"
        value={decoration.angle}
        onNumber={(wanted) => {
          const angle = ((wanted % 360) + 360) % 360;
          update({ angle });
          return angle;
        }}
      />
      </div>
      <div className="action-row">
        {[
          ['Bring forward', 'Forward', 'forward', { type: 'decoration/order', id, direction: 'forward' }],
          ['Send back', 'Back', 'back', { type: 'decoration/order', id, direction: 'back' }],
          ['Copy', 'Copy', 'copy', { type: 'decoration/copy', id }],
          ['Delete', 'Delete', 'remove', { type: 'decoration/remove', id }],
        ].map(([name, short, icon, action]) => (
          <button
            type="button"
            key={name}
            aria-label={name}
            title={name}
            onClick={() => onAction(action.type === 'decoration/copy' ? { ...action, newId: newId() } : action)}
          >
            <Icon name={icon} />
            {short}
          </button>
        ))}
      </div>
    </section>
  );
}
