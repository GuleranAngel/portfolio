// One Face, Six Words: the posters and the six words they are built on.
// Used by the case study page and by the poster viewer in Angel OS, so the copy lives in one place.
export type Poster = { img: string; file: string; title: string; kind: string; alt: string; bg: string; note: string };
export type Word = { n: string; ko: string; en: string; statement: string; body: string; rule: string; posters: Poster[] };

const P = (img: string, title: string, alt: string, note: string, bg = '#f2f1ec', kind = 'Poster'): Poster => ({ img, file: '', title, kind, alt, bg, note });

export const WORDS: Word[] = [
  {
    n: '01', ko: '초점', en: 'Focus',
    statement: 'One strip in focus.',
    body: 'One sharp strip cut out of a blurred face, then a second poster where the focus finds her eyes.',
    rule: 'One strip stays sharp, the rest blurs',
    posters: [
      P('mai-focus-1', 'Focus, first', 'A blurred portrait of Mai with one sharp vertical strip over her eye and hand, the word focus. beside it', 'One sharp strip cut out of a blurred face.', '#111'),
      P('mai-focus-2', 'Focus, second', 'Mai behind horizontal bands of a photo, only the band with her eyes sharp, distance marks from 0.5 m to infinity on the left', 'Then a focus that finds her eyes, one band at a time.'),
    ],
  },
  {
    n: '02', ko: '이름', en: 'Name',
    statement: 'Two syllables, one page.',
    body: 'The two syllables of her name, set big enough to hold the page. The collage that started the series was built around her name too.',
    rule: 'Her name, big enough to hold the page',
    posters: [
      P('mai-name', 'Name', 'The Hangul syllables 마 and 이 in huge black type filling the page, with Mai in a beret cut into the white', 'The two syllables of her name, big enough to hold the page.'),
      P('mai-collage', 'The collage that started it', 'A collage of photos of Mai inside the shape of her silhouette, red halftone squares and the name 마이 in Hangul', 'The collage that started the series, built around her name.', '#e9e4d8', 'Collage'),
    ],
  },
  {
    n: '03', ko: '조각', en: 'Pieces',
    statement: 'Kept in pieces, put back together.',
    body: 'A face kept in pieces, then put back together with scissors, tape and patience.',
    rule: 'Cut apart, then taped back together',
    posters: [
      P('mai-pieces-1', 'Pieces, first', 'Cut-out pieces of a face, an eye and lips, floating on white with the words put back together', 'A face kept in pieces.'),
      P('mai-pieces-2', 'Pieces, second', 'Four cut-out pieces of a face, eyes, nose and lips, stacked on white next to the word 조각', 'Put back together with scissors, tape and patience.'),
    ],
  },
  {
    n: '04', ko: '격자', en: 'Grid',
    statement: 'A day, sorted into squares.',
    body: 'A day of photos snapped to squares. Every square holds a small part of her day.',
    rule: 'A day of photos snapped to squares',
    posters: [
      P('mai-grid-dark', 'Grid, dark', 'A black grid with photos of Mai in some of the squares and the Hangul 한 칸씩 spread across the page', 'A day of photos snapped to squares.', '#111'),
      P('mai-grid-bands', 'Grid, bands', 'A white grid of wide bands, each holding a crop of Mai: her eyes, her lips, her shoulder', 'Every square holds a small part of her day.'),
      P('mai-grid-letter', 'Grid, letter window', 'The Hangul letter 칸, a square, used as a window onto a photo of Mai', 'The word 칸, one square, used as a window.'),
      P('mai-grid-moved', 'Grid, moved', 'A loose white grid with small photos of Mai moved out of line', 'Everything has a place. She keeps moving it.'),
    ],
  },
  {
    n: '05', ko: '목소리', en: 'Voice',
    statement: 'The voice arrives first.',
    body: 'Her words run around her outline, because the voice arrives before the face.',
    rule: 'Her words run around her outline',
    posters: [
      P('mai-voice-1', 'Voice, first', 'Mai on white with a line of English and Korean text running around her outline', 'Her words run around her outline.'),
      P('mai-voice-2', 'Voice, second', 'Mai in a fur coat on white, lines of text circling her like sound', 'Because the voice arrives first.'),
    ],
  },
  {
    n: '06', ko: '선', en: 'Line',
    statement: 'Where the page ends and she begins.',
    body: 'Thin lines cross the photo at eye level and down the middle. In the second poster, the line is where the page ends and she begins.',
    rule: 'Lines at eye level and down the middle',
    posters: [
      P('mai-line-1', 'Line, first', 'A close portrait of Mai crossed by thin guide lines at eye level, with the Hangul 선 in white', 'Thin lines at eye level and straight down the middle.', '#111'),
      P('mai-line-2', 'Line, second', 'Mai on the right half of the page, a vertical line where the photo ends, the Hangul 선 in black on the left', 'The line where the page ends and she begins.'),
    ],
  },
];

// The viewer in Angel OS also shows the poster that only appears on the wall
const EXTRA: Record<string, Poster> = {
  '04': P('mai-grid-3', 'Grid, open squares', 'A pale grid with a few squares opened onto photos of Mai, the rest left empty', 'A few squares open, the rest stay empty.'),
};
export const POSTERS = WORDS.flatMap((w) => [...w.posters, ...(EXTRA[w.n] ? [EXTRA[w.n]] : [])].map((p) => ({ ...p, n: w.n, ko: w.ko, en: w.en.toLowerCase() })))
  .map((p, i) => ({ ...p, file: `${String(i + 1).padStart(2, '0')}-${p.img.replace('mai-', '')}.png` }));
