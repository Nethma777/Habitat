import { ART } from './stickers.jsx';

// Other words a person might look for. The name and the group are always searched too.
const ALSO = {
  'flower-blue': 'blossom spring', 'flower-lilac': 'blossom spring purple', 'flower-blush': 'blossom spring pink',
  'daisy-white': 'flower blossom spring', 'daisy-blush': 'flower blossom spring pink', 'tulip-blush': 'flower spring pink', 'tulip-blue': 'flower spring', 'tulip-butter': 'flower spring',
  lavender: 'flower purple calm', 'leaf-sage': 'green plant branch', 'leaf-teal': 'green plant branch', eucalyptus: 'green plant branch leaf', monstera: 'green plant tropical', plant: 'green leaf home garden',
  mushroom: 'forest autumn toadstool', shell: 'sea beach summer holiday', butterfly: 'insect spring', bee: 'insect honey nature animal',
  star: 'night gold', moon: 'night sleep', 'moon-stars': 'night sleep bedtime', cloud: 'weather rain', sun: 'weather summer warm', rainbow: 'weather colours hope', raindrops: 'weather rain water sad', sparkles: 'shine stars magic',
  cup: 'coffee tea hot chocolate drink mug', tea: 'coffee boba juice drink summer', cherries: 'fruit red', strawberry: 'fruit red berry', lemon: 'fruit yellow', cake: 'birthday sweet dessert', cupcake: 'birthday sweet dessert', croissant: 'breakfast bread bakery',
  book: 'read reading study', candle: 'light relax calm', envelope: 'mail post message', camera: 'photo picture memory', headphones: 'music podcast listen', record: 'music vinyl song', window: 'home view', lamp: 'light night bedroom', bath: 'self care relax wash',
  pencil: 'write study school draw', laptop: 'work computer study', dumbbell: 'gym exercise workout sport', water: 'drink health', checklist: 'to do list plan', bag: 'shopping buy clothes', suitcase: 'travel trip holiday', plane: 'travel trip message',
  gift: 'present birthday christmas', 'balloon-blush': 'party birthday pink', 'balloon-blue': 'party birthday', bunting: 'party birthday flags', trophy: 'win goal proud', cat: 'pet animal kitten', bunny: 'pet animal rabbit easter', heart: 'love red', 'heart-lilac': 'love purple', bow: 'ribbon cute',
};

// Every word typed must be found, so "pink flower" finds less than "flower". Words may be half typed.
export function findArt(kind, wanted) {
  const words = wanted.toLowerCase().split(/\s+/).filter(Boolean);
  return Object.entries(ART).filter(([id, art]) => {
    if (art.kind !== kind) return false;
    const about = `${art.name} ${art.group} ${ALSO[id] ?? ''}`.toLowerCase();
    return words.every((word) => about.split(/\s+/).some((known) => known.startsWith(word)));
  });
}
