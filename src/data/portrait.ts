import images from './images.json';
import { versioned } from './asset-version';

// Angel in dots and as a photo: the same frame, so one can open into the other.
// The dots are SVG (scripts/build-portrait.mjs). n is how many dots fit across.
const photo = (images as Record<string, { widths: number[]; v: string }>)['angel-photo'];
const set = (ext: string) => photo.widths.map((w) => `/img/angel-photo-${w}.${ext}?v=${photo.v} ${w}w`).join(', ');

export const PORTRAIT = {
  large: { src: versioned('/img/angel-dots-large.svg'), n: 104 },
  small: { src: versioned('/img/angel-dots-small.svg'), n: 54 }, // fewer, bigger dots for anything under about 250 px
  photo: { avif: set('avif'), webp: set('webp') },
};
