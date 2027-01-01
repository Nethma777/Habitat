import { ART } from '../art/stickers.jsx';
import { Wash } from '../art/PageArt.jsx';
import { lookOf } from '../theme/looks.js';

// Each picture: id, left %, top %, width %, angle.
export const COVERS = {
  bouquet: { name: 'Bouquet', art: [['leaf-sage', 66, 50, 26, 22], ['flower-lilac', 42, 62, 26, -10], ['flower-blue', 58, 70, 34, 8]] },
  meadow: { name: 'Meadow', art: [['butterfly', 62, 40, 26, 12], ['tulip-blush', 48, 66, 20, -8], ['daisy-white', 64, 74, 24, 6], ['lavender', 82, 62, 12, 10]] },
  sky: { name: 'Night sky', art: [['moon-stars', 52, 54, 40, 0], ['star', 30, 72, 12, -12], ['cloud', 58, 80, 36, 0]] },
  berries: { name: 'Berries', art: [['strawberry', 40, 64, 28, -12], ['cherries', 64, 56, 30, 10], ['lemon', 66, 78, 22, 14]] },
  cosy: { name: 'Cosy', art: [['candle', 74, 54, 17, 0], ['cup', 40, 66, 30, -4], ['book', 58, 78, 36, 4]] },
  plain: { name: 'Plain', art: [] },
};

export default function JournalCover({ journal: { name, year, cover, theme } }) {
  return (
    <span className="jcover" style={lookOf({ paperColor: '#FBFAFC', colours: theme })}>
      <Wash />
      {(COVERS[cover] ?? COVERS.plain).art.map(([id, left, top, width, angle]) => {
        const { Picture } = ART[id];
        return (
          <span key={id} className="jcover-art" aria-hidden="true" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, rotate: `${angle}deg` }}>
            <Picture />
          </span>
        );
      })}
      <span className="jcover-name">{name || 'My journal'}</span>
      <span className="jcover-year">{year}</span>
    </span>
  );
}
