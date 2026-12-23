// The portrait: drawn in dots, and the dots open into the photo on hover, on tap and from the keyboard.
// Used by Angel OS (Welcome, about.txt) and by the Services section of the normal website.

// size   'small' under about 250 px, 'large' above
// fit    which side of the slot decides the size: 'w', 'h' or 'box' (the smaller one)
export const portraitHTML = (p, size, fit, sizes) => {
  const d = p[size];
  const first = p.photo.webp.split(' ')[0];
  return `<span class="me-slot" data-fit="${fit}"><button type="button" class="me me--${size}" data-n="${d.n}" aria-pressed="false" aria-label="Show Angel’s photo"><span class="me__art">`
    + `<img class="me__dots" src="${d.src}" alt="" width="${d.n}" height="${d.n}" loading="lazy" decoding="async" draggable="false">`
    + `<picture class="me__photo"><source type="image/avif" srcset="${p.photo.avif}" sizes="${sizes}"><img src="${first}" srcset="${p.photo.webp}" sizes="${sizes}" alt="" width="1080" height="1080" loading="lazy" decoding="async" draggable="false"></picture>`
    + '</span></button></span>';
};

// Every dot has to cover a whole number of screen pixels, or a plaid pattern shows up in the dark parts.
// So the picture takes the biggest clean size that fits, and the orange behind it fills the rest.
function fit(b) {
  const slot = b.parentElement, n = Number(b.dataset.n), r = window.devicePixelRatio || 1;
  const w = slot.clientWidth, h = slot.clientHeight, by = slot.dataset.fit;
  const room = by === 'w' ? w : by === 'h' ? h : Math.min(w, h);
  if (!room) return;
  // a width set in the CSS may round up to the next clean size; in Welcome only by the 2 or 3 px its spacing can take
  const px = Math.max(1, Math.floor((room * r) / n + { w: 0.35, h: 0.06, box: 0.01 }[by]));
  slot.style.setProperty('--me', `${(px * n) / r}px`);
}
let listening = false;

export function wirePortrait(root) {
  const b = root.querySelector('.me');
  if (!b) return;
  fit(b);
  if (!listening) { listening = true; addEventListener('resize', () => document.querySelectorAll('.me').forEach(fit)); } // browser zoom, or another screen
  new ResizeObserver(() => fit(b)).observe(b.parentElement);
  let by = '';
  // hover goes by the pointer, not by what the browser says about the screen: a touch laptop can have a mouse too
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') b.classList.add('is-over'); });
  b.addEventListener('pointerleave', () => b.classList.remove('is-over'));
  b.addEventListener('pointerdown', (e) => { by = e.pointerType; });
  // only a tap or a key press keeps the photo on
  b.addEventListener('click', () => { if (by !== 'mouse') b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); by = ''; });
  // the dots wait for the photo, so they never open onto nothing
  const img = b.querySelector('.me__photo img');
  const ready = () => b.classList.add('is-ready');
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready, { once: true });
}
