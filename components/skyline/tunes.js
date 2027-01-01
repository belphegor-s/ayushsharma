/* The usual computer-keyboard piano: the home row is white keys, the row above is black.
   An index here is also the note's distance from C4 in semitones. */
export const KEYS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p', ';', "'"];

/* Tunes long out of copyright, arranged to fit those keys. `keys` is the melody, one key
   or hold (`-`) per step of `ms`; bars are only there for the eye. Underneath, each of
   `chords` lasts `each` steps and is rolled upwards, `voices` notes `roll` steps apart.
   `pickup` is how many steps come before the first chord. */
const SOURCES = [
  {
    name: 'Für Elise',
    by: 'Beethoven',
    ms: 190,
    keys: '; p | ; p ; j l k | h - - a d h | j - - d y j | k - - d ; p | ; p ; j l k | h - - a d h | j - - d k j | h - - - - -',
    chords: '. Am E Am . Am E Am',
    pickup: 2,
    each: 6,
    roll: 1,
    voices: 3,
  },
  {
    name: 'Moonlight Sonata',
    by: 'Beethoven',
    ms: 330,
    keys: 'd h k d h k d h k d h k | d h k d h k d h k d h k | f h k f h k f u l f u l | d y l d h k d h j s y j | a d h d h k h - - - - -',
    chords: 'Am Am Am Am F Bb E E Am Am',
    each: 6,
    roll: 3,
    voices: 1,
  },
  {
    name: 'Canon',
    by: 'Pachelbel',
    ms: 260,
    keys: '; - - - l - - - k - - - j - - - h - - - g - - - h - - - j - - - | k - - - j - - - h - - - g - - - f - - - d - - - f - - - s - - - | ; - k - l - j - k - h - j - g - h - f - g - d - h - f - j - l - | k - - - - - - -',
    chords: 'C G Am Em F C F G C G Am Em F C F G C G Am Em F C F G C .',
    each: 4,
    roll: 1,
    voices: 4,
  },
  {
    name: 'Swan Lake',
    by: 'Tchaikovsky',
    ms: 270,
    keys: '; - - - h j k l | ; - - k ; - - k | ; - - h k h f k | h - - - - - - - | ; - - - h j k l | ; - - k ; - - k | ; - - h k h f k | h - - - - - - -',
    chords: 'Am Am F Am Am Am F Am',
    each: 8,
    roll: 2,
    voices: 4,
  },
  {
    name: 'Ode to Joy',
    by: 'Beethoven',
    ms: 210,
    keys: 'd - d - f - g - | g - f - d - s - | a - a - s - d - | d - - s s - - - | d - d - f - g - | g - f - d - s - | a - a - s - d - | s - - a a - - -',
    chords: 'C G C C C G C G C G C C C G G C',
    each: 4,
    roll: 1,
    voices: 4,
  },
  {
    name: 'Morning Mood',
    by: 'Grieg',
    ms: 290,
    keys: 'g d s a s d | g d s a s d | g d g h d h | g d s a - - | g d s a s d | g d s a s d | g d g h d h | g d s a - -',
    chords: 'C C Am C C C Am C',
    each: 6,
    roll: 2,
    voices: 3,
  },
  {
    name: 'Minuet',
    by: 'Petzold',
    ms: 220,
    keys: 'h - s d t g | h - s - s - | j - g h j o | l - s - s - | g - h g t d | t - g t d s | d - t d s w | s - - - - -',
    chords: 'D D G D G D A D',
    each: 6,
    roll: 2,
    voices: 3,
  },
  {
    name: 'Lullaby',
    by: 'Brahms',
    ms: 330,
    keys: 'd d | g - - - d d | g - - - d g | k - j - - h | h - g - s d | f - s - s d | f - - - s f | j h g - j - | k - - - - -',
    chords: 'C C F C G G G C',
    pickup: 2,
    each: 6,
    roll: 2,
    voices: 3,
  },
  {
    name: 'Greensleeves',
    by: 'Traditional',
    ms: 170,
    keys: "h - | k - - - l - ; - - ' ; - | l - - - j - g - - h j - | k - - - h - h - - y h - | j - - - y - d - - - h - | k - - - l - ; - - ' ; - | l - - - j - g - - h j - | k - - j h - y - - t y - | h - - - - - - - - - - -",
    chords: 'Am Am G G Am Am E E Am Am G G Am E Am .',
    pickup: 2,
    each: 6,
    roll: 2,
    voices: 3,
  },
  {
    name: 'Amazing Grace',
    by: 'Traditional',
    ms: 330,
    keys: 'a - | f - - - h f | h - - - g - | f - - - s - | a - - - a - | f - - - h f | h - - - g - | k - - - - - | - - - - h - | k - - - h f | h - - - g - | f - - - s - | a - - - a - | f - - - h f | h - - - g - | f - - - - -',
    chords: 'F F Bb F F F C C F F Bb F F C F',
    pickup: 2,
    each: 6,
    roll: 2,
    voices: 3,
  },
  {
    name: 'Raag Bhupali',
    by: 'Hindustani classical',
    ms: 330,
    keys: 'a s d g h k - - | k h g d s a - - | d s a s d - g d | h g d s a - - -',
    chords: 'C5 C5 C5 C5',
    each: 8,
    roll: 2,
    voices: 3,
  },
  {
    name: 'Twinkle Twinkle',
    by: 'Traditional',
    ms: 400,
    keys: 'a a g g h h g - | f f d d s s a - | g g f f d d s - | g g f f d d s - | a a g g h h g - | f f d d s s a -',
    chords: 'C C F C F C G C C F C G C F C G C C F C F C G C',
    each: 2,
    roll: 0.5,
    voices: 4,
  },
  {
    name: 'Jingle Bells',
    by: 'Pierpont',
    ms: 160,
    keys: 'd - d - d - - - | d - d - d - - - | d - g - a - - s | d - - - - - - - | f - f - f - - f | f - d - d - d d | d - s - s - d - | s - - - g - - - | d - d - d - - - | d - d - d - - - | d - g - a - - s | d - - - - - - - | f - f - f - - f | f - d - d - d d | g - g - f - s - | a - - - - - - -',
    chords: 'C C C C F C G G C C C C F C G C',
    each: 8,
    roll: 2,
    voices: 4,
  },
  {
    name: 'Happy Birthday',
    by: 'Traditional',
    ms: 290,
    keys: 'a a | s - a - f - | d - - - a a | s - a - g - | f - - - a a | k - h - f - | d - s - u u | h - f - g - | f - - - - -',
    chords: 'F C C F F Bb C F',
    pickup: 2,
    each: 6,
    roll: 2,
    voices: 3,
  },
];

const ROOTS = { C: -12, D: -10, E: -8, F: -7, G: -17, A: -15, Bb: -14 };

/* Root, fifth, octave and the third above it: an open voicing that stays out of the
   melody's way. A `5` chord has no third, like a tanpura's drone. */
function voicing(chord) {
  const root = ROOTS[chord.replace(/[m5]$/, '')];
  return [root, root + 7, root + 12, root + (chord.endsWith('m') ? 15 : 16)];
}

/* A tune as `notes` to press and `backing` to go with them, both timed in ms. */
function arrange({ name, by, ms, keys, chords, pickup = 0, each, roll, voices }) {
  const steps = keys.split(' ').filter((step) => step !== '|');
  const notes = [];
  steps.forEach((step, i) => step !== '-' && notes.push({ key: KEYS.indexOf(step), at: i * ms }));
  const backing = chords.split(' ').flatMap((chord, i) =>
    chord === '.'
      ? []
      : voicing(chord)
          .slice(0, voices)
          .map((key, v) => ({ key, at: (pickup + i * each + v * roll) * ms }))
  );
  return { name, by, notes, backing, length: steps.length * ms };
}

export const TUNES = SOURCES.map(arrange);

/* ---------- the visitor's own ---------- */

const STORAGE_KEY = 'piano';
const MAX_NOTES = 300;
// A long think between two notes is not part of the tune.
const MAX_GAP = 1500;

export function readOwn() {
  try {
    const notes = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
    return notes.filter(({ key, at }) => KEYS[key] && at >= 0).slice(0, MAX_NOTES);
  } catch {
    return [];
  }
}

export function saveOwn(notes) {
  try {
    if (notes.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

/* Adds a note `gap` ms after the last one. */
export function record(notes, key, gap) {
  if (notes.length >= MAX_NOTES) return notes;
  const last = notes.at(-1);
  return [...notes, { key, at: last ? last.at + Math.round(Math.min(gap, MAX_GAP)) : 0 }];
}
