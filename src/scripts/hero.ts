// The hero on /site: the live dot field from Angel OS behind the headline.
// The boxes under the headline and the intro stay calm, so the orange only drifts through the empty part.
// Reduced motion gets one still frame. Otherwise it rests off screen, and the button pauses it (WCAG 2.2.2).
import { dotField } from '../os/dots.js';

const hero = document.querySelector<HTMLElement>('[data-hero]');
const host = document.querySelector<HTMLElement>('[data-hero-field]');
const toggle = document.querySelector<HTMLButtonElement>('[data-hero-toggle]');
if (hero && host && toggle) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const texts = [...hero.querySelectorAll<HTMLElement>('[data-calm]')];
  const calm: number[][] = [];
  const measure = () => {
    const h = hero.getBoundingClientRect();
    calm.splice(0, 2, ...texts.map((el) => {
      const r = document.createRange();
      r.selectNodeContents(el); // the words themselves, not the block they sit in
      const b = r.getBoundingClientRect();
      return [b.left - h.left - 28, b.top - h.top - 20, b.right - h.left + 28, b.bottom - h.top + 28];
    }));
  };
  measure();
  const field = dotField(host, { gap: innerWidth < 768 ? 9 : 11, bg: [7, 7, 7], start: 3.1, calm });
  const again = () => { measure(); field.redraw(); };
  document.fonts?.ready.then(again);
  addEventListener('resize', again);

  if (!reduce) {
    let off = false, seen = true;
    const sync = () => {
      field.pause(off || !seen);
      toggle.dataset.paused = off ? '1' : '0';
      toggle.setAttribute('aria-label', off ? 'Play background' : 'Pause background');
    };
    toggle.hidden = false;
    toggle.addEventListener('click', () => { off = !off; sync(); });
    new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }).observe(hero);
  }
}
