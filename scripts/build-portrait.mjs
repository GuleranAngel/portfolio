// Turns the two dotted portraits into SVG circles, so the dots stay sharp on every screen.
// Usage: node scripts/build-portrait.mjs <source-folder>
// Reads angel_dots_large.png and angel_dots_small.png: dark dots on orange, one dot per 16 px cell.
// Every dot keeps its own centre and size; nothing is redrawn or moved.
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const SRC = process.argv[2];
if (!SRC) throw new Error('Pass the source folder');
const CELL = 16, BG = '#ff4f1f', INK = '#111110';

for (const size of ['large', 'small']) {
  const { data, info } = await sharp(join(SRC, `angel_dots_${size}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, N = W / CELL;
  if (W !== info.height || !Number.isInteger(N)) throw new Error(`angel_dots_${size}.png is not a square grid of ${CELL} px cells`);
  // how much ink each pixel holds, read from the red channel: 255 is background, 17 is ink
  const ink = new Float32Array(W * W);
  for (let i = 0; i < ink.length; i++) ink[i] = Math.min(1, Math.max(0, (255 - data[i * 3]) / 238));
  const sum = (a, cx, cy) => { let s = 0; for (let y = cy * CELL; y < (cy + 1) * CELL; y++) for (let x = cx * CELL; x < (cx + 1) * CELL; x++) s += a[y * W + x]; return s; };
  const want = Array.from({ length: N * N }, (_, i) => sum(ink, i % N, Math.floor(i / N)));
  const r = want.map((a) => Math.sqrt(a / Math.PI));
  // big dots spill into the next cell, so draw, compare with the original and correct
  const draw = () => {
    const out = new Float32Array(W * W);
    r.forEach((rad, i) => {
      if (rad < 0.2) return;
      const cx = (i % N + 0.5) * CELL, cy = (Math.floor(i / N) + 0.5) * CELL, R = Math.ceil(rad + 1);
      for (let y = Math.max(0, cy - R); y < Math.min(W, cy + R); y++) for (let x = Math.max(0, cx - R); x < Math.min(W, cx + R); x++) {
        const c = Math.min(1, Math.max(0, rad - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + 0.5));
        if (c > out[y * W + x]) out[y * W + x] = c;
      }
    });
    return out;
  };
  for (let k = 0; k < 12; k++) {
    const now = draw();
    r.forEach((rad, i) => { const d = want[i] - sum(now, i % N, Math.floor(i / N)); r[i] = Math.max(0, rad + d / (2 * Math.PI * Math.max(rad, 1)) * 0.9); });
  }
  const end = draw();
  let diff = 0; for (let i = 0; i < end.length; i++) diff += Math.abs(end[i] - ink[i]);

  // dots of the same size share one path: a round cap on an almost empty line is a perfect circle
  const groups = new Map();
  r.forEach((rad, i) => {
    const w = Math.round((rad * 2 / CELL) * 50) / 50;
    if (w > 0.03) groups.set(w, (groups.get(w) ?? '') + `M${i % N + 0.5} ${Math.floor(i / N) + 0.5}h.001`);
  });
  const paths = [...groups].sort((a, b) => a[0] - b[0]).map(([w, d]) => `<path stroke-width="${w}" d="${d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${W}" height="${W}"><path fill="${BG}" d="M0 0h${N}v${N}H0z"/><g fill="none" stroke="${INK}" stroke-linecap="round">${paths}</g></svg>`;
  await writeFile(`public/img/angel-dots-${size}.svg`, svg);
  console.log(size, `${N} x ${N} dots, ${groups.size} sizes, ${Math.round(svg.length / 1024)} KB, average difference from the original ${(100 * diff / end.length).toFixed(2)}%`);
}
