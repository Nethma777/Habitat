import DraftText from '../sections/DraftText.jsx';
import { nameOf } from './DecorationLayer.jsx';
import { setWidth } from './geometry.js';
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

export default function Inspector({ decoration, onAction }) {
  const { id } = decoration;
  const update = (changes) => onAction({ type: 'decoration/update', id, changes });
  const hasWords = decoration.kind === 'note' || decoration.kind === 'label';

  return (
    <section className="panel inspector" aria-label="Selected decoration" key={id}>
      <h2>{nameOf(decoration)}</h2>
      {hasWords && (
        <label className="field field-wide">
          <span>Text</span>
          <DraftText
            multiline
            rows={3}
            aria-label="Text"
            value={decoration.content.text}
            onCommit={(text) => update({ content: { ...decoration.content, text } })}
          />
        </label>
      )}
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
      <div className="button-pair">
        <button type="button" onClick={() => onAction({ type: 'decoration/order', id, direction: 'forward' })}>Bring forward</button>
        <button type="button" onClick={() => onAction({ type: 'decoration/order', id, direction: 'back' })}>Send back</button>
        <button type="button" onClick={() => onAction({ type: 'decoration/copy', id, newId: newId() })}>Copy</button>
        <button type="button" onClick={() => onAction({ type: 'decoration/remove', id })}>Delete</button>
      </div>
    </section>
  );
}
