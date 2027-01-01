import { memo, useRef, useState } from 'react';
import { ART } from '../art/stickers.jsx';
import { photoUrl } from './photos.js';
import { moveBox, resizeBox, rotateBox, toPagePoint } from './geometry.js';

const STEP = 5;
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const WORDED = { note: 'Sticky note', label: 'Label', photo: 'Photo' };

export function nameOf(decoration) {
  const { kind, asset, content } = decoration;
  if (WORDED[kind]) {
    const title = asset.startsWith('bubble') ? 'Speech bubble' : WORDED[kind];
    return content.text ? `${title}: ${content.text}` : title;
  }
  const name = ART[asset]?.name ?? 'Unknown';
  return kind === 'piece' ? name : `${name} ${kind}`;
}

function Contents({ decoration: { kind, asset, content } }) {
  const [isMissing, setIsMissing] = useState(false);
  const Picture = ART[asset]?.Picture;
  if (Picture) return <Picture />;
  if (kind === 'photo') {
    return (
      <span className="photo-frame">
        {isMissing ? <span className="photo-missing">This photo can't be shown right now</span> : <img src={photoUrl(content)} alt="" draggable={false} onError={() => setIsMissing(true)} />}
        {asset === 'polaroid' && <span className="photo-caption">{content.text}</span>}
      </span>
    );
  }
  return <span className="decoration-words">{content.text}</span>;
}

const sameBox = (a, b) => ['x', 'y', 'width', 'height', 'angle'].every((key) => a[key] === b[key]);
const boxOf = ({ x, y, width, height, angle }) => ({ x, y, width, height, angle });

// Only what each gesture is meant to change.
const CHANGES = {
  move: ({ x, y }) => ({ x, y }),
  resize: ({ x, y, width, height }) => ({ x, y, width, height }),
  rotate: ({ angle }) => ({ angle }),
};

const Decoration = memo(function Decoration({ decoration, decorating, selected, scale, pageHeight, onSelect, onAction }) {
  const drag = useRef(null);
  const [live, setLive] = useState(null); // where it is during a drag, before it is saved
  const box = live ?? decoration;

  const update = (changes) => onAction({ type: 'decoration/update', id: decoration.id, changes });

  const pagePoint = (event) => toPagePoint(event.clientX, event.clientY, drag.current.pageRect, scale);

  const start = (event) => {
    if (drag.current || event.button !== 0) return;
    const element = event.currentTarget;
    drag.current = {
      pointerId: event.pointerId,
      mode: event.target.dataset.handle ?? 'move',
      pageRect: element.parentElement.getBoundingClientRect(),
      box: boxOf(decoration),
    };
    drag.current.from = pagePoint(event);
    drag.current.next = drag.current.box;
    element.setPointerCapture?.(event.pointerId);
    onSelect(decoration.id);
  };

  const move = (event) => {
    const d = drag.current;
    if (d?.pointerId !== event.pointerId) return;
    // Read the page position again so scrolling during a drag stays accurate.
    d.pageRect = event.currentTarget.parentElement.getBoundingClientRect();
    const point = pagePoint(event);
    // A number typed just before the drag arrives after the press, so take the starting box at the first move.
    if (!live) d.box = boxOf(decoration);
    if (d.mode === 'resize') d.next = resizeBox(d.box, point);
    else if (d.mode === 'rotate') d.next = rotateBox(d.box, point);
    else d.next = moveBox(d.box, point.x - d.from.x, point.y - d.from.y, pageHeight);
    setLive(d.next);
  };

  const end = (event, keep) => {
    const d = drag.current;
    if (d?.pointerId !== event.pointerId) return;
    drag.current = null;
    setLive(null);
    if (keep && !sameBox(d.next, d.box)) update(CHANGES[d.mode](d.next));
  };

  const onKeyDown = (event) => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onAction({ type: 'decoration/remove', id: decoration.id });
    } else if (ARROWS[event.key]) {
      event.preventDefault();
      const size = event.shiftKey ? 1 : STEP;
      const [dx, dy] = ARROWS[event.key];
      const next = moveBox(decoration, dx * size, dy * size, pageHeight);
      if (!sameBox(next, decoration)) update(CHANGES.move(next));
    }
  };

  const controls = decorating
    ? {
        role: 'button',
        tabIndex: 0,
        'aria-pressed': selected,
        onPointerDown: start,
        onPointerMove: move,
        onPointerUp: (e) => end(e, true),
        onPointerCancel: (e) => end(e, false),
        onLostPointerCapture: (e) => end(e, false),
        onFocus: () => onSelect(decoration.id),
        onKeyDown,
      }
    : { role: 'img' };

  return (
    <div
      className={`decoration decoration-${decoration.kind} art-is-${decoration.asset}${selected ? ' is-selected' : ''}${live ? ' is-moving' : ''}`}
      aria-label={nameOf(decoration)}
      style={{
        // A drag only changes the transform, which browsers can do without redrawing the page.
        left: decoration.x,
        top: decoration.y,
        width: box.width,
        height: box.height,
        transform: `${live ? `translate(${live.x - decoration.x}px, ${live.y - decoration.y}px) ` : ''}rotate(${box.angle}deg)`,
      }}
      {...controls}
    >
      <Contents decoration={decoration} />
      {decorating && selected && (
        <>
          <span className="handle handle-rotate" data-handle="rotate" aria-hidden="true" />
          <span className="handle handle-resize" data-handle="resize" aria-hidden="true" />
        </>
      )}
    </div>
  );
});

export default function DecorationLayer({ decorations, decorating, selectedId, ...props }) {
  return (
    <div className={`decoration-layer${decorating ? ' is-decorating' : ''}`} data-testid="decoration-layer">
      {decorations.map((decoration) => (
        <Decoration
          key={decoration.id}
          decoration={decoration}
          decorating={decorating}
          selected={decorating && decoration.id === selectedId}
          {...props}
        />
      ))}
    </div>
  );
}
