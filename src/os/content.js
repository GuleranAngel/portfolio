// Angel OS: what every app shows. The desktop (windows) and the phone (full-screen apps)
// both render through these builders, so the content only lives in one place.
// The data (projects and every module of each Behance presentation, in order) is written into the page at build time.
import { onLongPress } from './press.js';
import { gallery } from './gallery.js';
export const DATA = JSON.parse(document.getElementById('aos-data').textContent);
export const PERSON = DATA.person;
export const PROJECTS = DATA.projects;
export const NORMAL_URL = DATA.normal;
export const caseUrl = (p) => p.url;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const linkFor = (route) => `${location.origin}/${route ? '#' + route : ''}`;
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('aos-' + k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem('aos-' + k, JSON.stringify(v)); } catch (e) {} }
};

// ---------------------------------------------------------------- file system
export const FOLDER_OF = { topout: 'Topout', atlas: 'Atlas Pay', pog: 'POG' };
export const PROJECT_OF = Object.fromEntries(PROJECTS.map((p) => [p.name, p]));
export const PROJECT_BY_ID = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));
export const FOLDERS = {};
PROJECTS.forEach((p) => { FOLDERS[p.name] = p.files.map((f) => ({ ...f, p })); });
FOLDERS.Work = [
  { type: 'folder', name: 'Topout', id: 'topout' },
  { type: 'folder', name: 'Atlas Pay', id: 'atlas' },
  { type: 'folder', name: 'POG', id: 'pog' },
  { type: 'posters', name: 'One Face, Six Words', id: 'mai' },
  { type: 'text', name: 'about.txt' },
  { type: 'contact', name: 'contact.vcf' }
];
// One Face, Six Words has no folder window: it opens its own poster viewer
export const SIDEBAR = ['Work', 'Topout', 'Atlas Pay', 'POG', 'One Face, Six Words'];

export function glyph(kind, opts = {}) {
  if (kind === 'posters') return `<span class="glyph glyph--posters" aria-hidden="true"><i></i><i style="background-image:url('${opts.p ? opts.p.files[0].thumb : ''}')"></i></span>`;
  if (kind === 'folder') return `<span class="glyph glyph--folder" style="--g1:${opts.p ? opts.p.color : '#e4e1d9'}" aria-hidden="true"></span>`;
  if (kind === 'site') return '<span class="glyph glyph--site" aria-hidden="true"><i></i></span>';
  if (kind === 'capsule') return '<span class="glyph glyph--capsule" aria-hidden="true"><i></i><i></i></span>';
  if (kind === 'doom') return `<span class="glyph glyph--doom" aria-hidden="true">${flame()}</span>`;
  return `<span class="glyph glyph--file" aria-hidden="true"><b>${esc(opts.ext || '')}</b></span>`;
}

// DOOM.exe's icon: a pixel flame (drawn here, not the game's logo)
const FLAME = ['......1.....', '.....11.....', '.....121..1.', '....1221..1.', '...12321.121', '...1233211221', '..12333212321', '..123433223321', '.1234443323321', '.12344443433321', '.1234444443321.', '..12344444321..', '..1233444321...', '...12333321....', '....112211.....'];
const FIRE = { 1: '#5a1206', 2: '#b3260c', 3: '#ec5a12', 4: '#ffc23a' };
export const flame = () => `<svg class="flame" viewBox="0 0 15 15" shape-rendering="crispEdges" aria-hidden="true">${FLAME.map((r, y) => [...r].map((c, x) => FIRE[c] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${FIRE[c]}"/>` : '').join('')).join('')}</svg>`;

// Thumbnails load as they scroll near view. The browser's own loading="lazy" measures against the page,
// and a folder scrolls inside its window, so it fetched every one at once.
const scrollerOf = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll') return p; } return null; };
export function lazyImages(root) {
  const imgs = [...root.querySelectorAll('img[data-src]')];
  if (!imgs.length) return;
  const show = (img) => { img.src = img.dataset.src; img.removeAttribute('data-src'); };
  if (!('IntersectionObserver' in window)) return imgs.forEach(show);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { root: scrollerOf(imgs[0]), rootMargin: '240px 0px' });
  imgs.forEach((img) => io.observe(img));
}

function thumb(f) {
  if (f.type === 'image' || f.type === 'video') {
    return `<span class="file__thumb"><img data-src="${f.thumb}" alt="" decoding="async" width="${f.tw}" height="${f.th}">${f.type === 'video' ? '<span class="file__kind">Video</span>' : ''}</span>`;
  }
  if (f.type === 'folder') return `<span class="file__thumb file__thumb--bare">${glyph('folder', { p: PROJECT_OF[f.name] })}</span>`;
  if (f.type === 'posters') return `<span class="file__thumb file__thumb--bare">${glyph('posters', { p: PROJECT_BY_ID[f.id] })}</span>`;
  return `<span class="file__thumb file__thumb--bare">${glyph('file', { ext: f.name.split('.').pop().toUpperCase() })}</span>`;
}

// ---------------------------------------------------------------- builders
// Each builder gets (body, opts, ctx).
// ctx = { mode: 'desk' | 'phone', open(id, opts, from), say(text), setTitle(text), route(r), menu(items, event) }

export async function copyText(text, ctx, done = 'Copied') {
  try { await navigator.clipboard.writeText(text); ctx.say(done); }
  catch (e) { ctx.say(text); }
}
export const copyEmail = (ctx) => copyText(PERSON.email, ctx, 'Email copied');
// "Write an email" does the same thing everywhere: on the desktop it opens the message window
// (the address, a copy button and a way into the mail app), on the phone it goes straight to the mail app.
const mailBtn = (ctx, label = 'Write an email', subject = '') => (ctx.mode === 'desk'
  ? `<button type="button" class="os-btn os-btn--hot" data-mail="${esc(subject)}">${label}</button>`
  : `<a class="os-btn os-btn--hot" href="mailto:${PERSON.email}${subject ? '?subject=' + encodeURIComponent(subject) : ''}">${label}</a>`);
const wireMail = (body, ctx) => body.querySelectorAll('[data-mail]').forEach((b) => b.addEventListener('click', () => ctx.open('mail', { subject: b.dataset.mail }, b)));

function folder(body, { name = 'Work' } = {}, ctx) {
  const render = (n) => {
    const files = FOLDERS[n] || [];
    const p = PROJECT_OF[n];
    ctx.setTitle(n === 'Work' ? 'Work' : 'Work / ' + n);
    ctx.route && ctx.route(p ? p.id : 'work');
    const side = ctx.mode === 'desk'
      ? `<nav class="folder__side" aria-label="Folders">${SIDEBAR.map((s) => `<button type="button" class="${s === n ? 'is-on' : ''}" data-go="${esc(s)}" ${s === n ? 'aria-current="true"' : ''}>${esc(s)}</button>`).join('')}</nav>`
      : '';
    const head = p
      ? `<header class="folder__head"><div><h2>${esc(p.name)}</h2><p>${esc(p.desc)}</p></div><a class="os-btn" href="${caseUrl(p)}" data-case>Read the case study</a></header>`
      : `<header class="folder__head"><div><h2>Selected work</h2><p>Three brands and a poster series, each built from one idea. Open one to look around.</p></div></header>`;
    const hint = ctx.mode === 'desk' ? 'Click to open' : 'Tap to open';
    body.innerHTML = `<div class="folder ${side ? '' : 'folder--solo'}">${side}<div class="folder__main">${head}
      <ul class="folder__grid" role="list">${files.map((f, i) => `<li><button type="button" class="file" data-i="${i}">${thumb(f)}<span class="file__name">${esc(f.name)}</span></button></li>`).join('')}</ul>
      <p class="folder__status" aria-live="polite">${files.length} items. ${hint}.</p></div></div>`;
    const status = body.querySelector('.folder__status');
    lazyImages(body);
    const cs = body.querySelector('[data-case]');
    if (cs) cs.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); ctx.open('case', { p }, cs); });
    body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { const x = PROJECT_OF[b.dataset.go]; if (x && x.kind === 'posters') ctx.open(x.id, {}, b); else render(b.dataset.go); }));
    const openFile = (f, b) => {
      if (f.type === 'folder') return ctx.mode === 'desk' ? render(f.name) : ctx.open(f.id, {}, b);
      if (f.type === 'posters') return ctx.open(f.id, {}, b);
      if (f.type === 'text') return ctx.open('about', {}, b);
      if (f.type === 'contact') return ctx.open('contact', {}, b);
      const list = files.filter((x) => x.type === 'image' || x.type === 'video');
      ctx.open('viewer', { list, idx: list.indexOf(f) }, b);
    };
    body.querySelectorAll('.file').forEach((b) => {
      const f = files[+b.dataset.i];
      const select = () => {
        body.querySelectorAll('.file.is-sel').forEach((x) => x.classList.remove('is-sel'));
        b.classList.add('is-sel');
        status.textContent = `${files.length} items, 1 selected: ${f.name}`;
      };
      // one click opens, like the icons on the desktop (the second click of a double-click does nothing extra)
      b.addEventListener('click', (e) => { if (e.detail > 1) return; if (ctx.mode === 'desk') select(); openFile(f, b); });
      const menu = (e) => {
        if (!ctx.menu) return;
        select();
        const items = [['Open', () => openFile(f, b)]];
        if (f.p) items.push(['Get info', () => ctx.open('info', { file: f }, b)], '-', ['Read the case study', () => ctx.open('case', { p: f.p }, b)]);
        if (f.type === 'folder') items.push(['Copy link', () => copyText(linkFor(f.id), ctx, 'Link copied')]);
        ctx.menu(items, e);
      };
      b.addEventListener('contextmenu', (e) => { e.preventDefault(); if (ctx.mode === 'desk' || e.pointerType === 'mouse') menu(e); });
      if (ctx.mode !== 'desk') onLongPress(b, menu);
    });
  };
  render(name);
}

// The viewer: arrows or swipes step through; pictures zoom (wheel, pinch, double-click, + and -) and pan;
// videos that have a soundtrack play a full cut with a sound switch.
let soundOn = false; // once someone turns sound on, the next film starts with it
const SPK = (on) => `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" fill="currentColor"/>${on
  ? '<path d="M13 7a4 4 0 0 1 0 6M15.2 4.8a7 7 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
  : '<path d="M13.5 7.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'}</svg>`;

function viewer(body, { list, idx = 0 }, ctx) {
  body.innerHTML = `<div class="viewer"><div class="viewer__wrap"><div class="viewer__stage"></div>
      <div class="viewer__tools" hidden><button type="button" data-z="-" aria-label="Zoom out">&minus;</button><button type="button" data-z="0" class="viewer__pct" aria-label="Fit to the window">100%</button><button type="button" data-z="+" aria-label="Zoom in">+</button></div>
      <button type="button" class="viewer__sound" hidden></button></div>
    <div class="viewer__bar"><button type="button" class="viewer__nav" data-d="-1" aria-label="Previous">&larr;</button><p class="viewer__cap" aria-live="polite"></p><button type="button" class="viewer__nav" data-d="1" aria-label="Next">&rarr;</button></div></div>`;
  const stage = body.querySelector('.viewer__stage'), cap = body.querySelector('.viewer__cap');
  const tools = body.querySelector('.viewer__tools'), pct = body.querySelector('.viewer__pct'), snd = body.querySelector('.viewer__sound');
  const zin = tools.querySelector('[data-z="+"]'), zout = tools.querySelector('[data-z="-"]');
  let img = null, vid = null, z = { s: 1, x: 0, y: 0 };

  // ---- zoom: the picture's box fills the stage; the image sits contained inside it
  const fit = () => {
    const bw = img.clientWidth, bh = img.clientHeight, ar = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    let cw = bw, ch = bw / ar;
    if (ch > bh) { ch = bh; cw = bh * ar; }
    return { bw, bh, cw, ch, ox: (bw - cw) / 2, oy: (bh - ch) / 2 };
  };
  const maxS = () => { const r = fit(); return Math.min(8, Math.max(3, 2.5 * (img.naturalWidth || 1) / (r.cw || 1))); };
  const paint = (anim) => {
    if (!img) return;
    const r = fit();
    // small picture: keep it centred; big picture: no empty gaps at the edges
    const keep = (t, b, c, o) => z.s * c <= b ? (b - z.s * c) / 2 - z.s * o : Math.min(-z.s * o, Math.max(b - z.s * (o + c), t));
    z.x = keep(z.x, r.bw, r.cw, r.ox); z.y = keep(z.y, r.bh, r.ch, r.oy);
    img.classList.toggle('is-anim', !!anim && !RM);
    img.style.transform = z.s > 1.001 ? `translate(${z.x}px, ${z.y}px) scale(${z.s})` : '';
    stage.classList.toggle('is-zoomed', z.s > 1.001);
    pct.textContent = Math.round(z.s * 100) + '%';
    zin.disabled = z.s >= maxS() - 0.01;
    zout.disabled = pct.disabled = z.s <= 1.001;
  };
  const zoomAt = (s2, px, py, anim) => {
    if (!img) return;
    s2 = Math.min(maxS(), Math.max(1, s2));
    z.x = px - (px - z.x) * (s2 / z.s); z.y = py - (py - z.y) * (s2 / z.s); z.s = s2;
    paint(anim);
  };
  const local = (cx, cy) => { const r = stage.getBoundingClientRect(); return { x: cx - r.left - img.offsetLeft, y: cy - r.top - img.offsetTop }; };
  const mid = () => ({ x: img.clientWidth / 2, y: img.clientHeight / 2 });
  const zoomKey = (k) => {
    if (!img) return;
    const m = mid();
    if (k === '0') zoomAt(1, m.x, m.y, true);
    else zoomAt(z.s * (k === '-' ? 1 / 1.6 : 1.6), m.x, m.y, true);
  };
  tools.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => zoomKey(b.dataset.z)));
  ctx.zoom = (k) => zoomKey(k === '=' ? '+' : k);

  // a mouse wheel zooms; a trackpad's two-finger scroll pans and its pinch (ctrl + wheel) zooms
  stage.addEventListener('wheel', (e) => {
    if (!img) return;
    e.preventDefault();
    const pan = !e.ctrlKey && (Math.abs(e.deltaX) > 0.5 || (e.deltaMode === 0 && Math.abs(e.deltaY) < 40 && !Number.isInteger(e.deltaY)));
    if (pan) { if (z.s > 1.001) { z.x -= e.deltaX; z.y -= e.deltaY; paint(); } return; }
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, p = local(e.clientX, e.clientY);
    zoomAt(z.s * Math.exp(-d * (e.ctrlKey ? 0.01 : 0.002)), p.x, p.y);
  }, { passive: false });

  // one pointer pans (or swipes to the next one), two pinch, a double tap toggles the zoom
  const pts = new Map();
  let drag = null, pinch = null, lastTap = null, lastType = 'mouse';
  stage.addEventListener('pointerdown', (e) => {
    lastType = e.pointerType;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (vid) { drag = { x: e.clientX, y: e.clientY, type: e.pointerType }; return; }
    if (!img) return;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      drag = null;
    } else if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, zx: z.x, zy: z.y, type: e.pointerType, moved: false };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!img || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      z.x += m.x - pinch.m.x; z.y += m.y - pinch.m.y;
      const p = local(m.x, m.y);
      zoomAt(z.s * d / pinch.d, p.x, p.y);
      pinch.d = d; pinch.m = m;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    if (z.s > 1.001) { z.x = drag.zx + dx; z.y = drag.zy + dy; paint(); stage.classList.add('is-panning'); }
  });
  const up = (e) => {
    if (vid) {
      if (drag && drag.type !== 'mouse') { const dx = e.clientX - drag.x; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) step(dx < 0 ? 1 : -1); }
      drag = null; return;
    }
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    stage.classList.remove('is-panning');
    if (pinch) {
      pinch = null;
      const rest = [...pts.values()][0];
      drag = rest ? { x: rest.x, y: rest.y, zx: z.x, zy: z.y, type: e.pointerType, moved: true } : null;
      return;
    }
    if (!drag) return;
    const d = drag; drag = null;
    if (e.type === 'pointercancel') return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (z.s <= 1.001 && d.type !== 'mouse' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return step(dx < 0 ? 1 : -1);
    if (d.moved || d.type === 'mouse') return; // a mouse double-click is handled below
    const now = performance.now();
    if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) { lastTap = null; toggle(e.clientX, e.clientY); }
    else lastTap = { t: now, x: e.clientX, y: e.clientY };
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  const toggle = (cx, cy) => { const p = local(cx, cy); if (z.s > 1.001) zoomAt(1, p.x, p.y, true); else zoomAt(2.5, p.x, p.y, true); };
  stage.addEventListener('dblclick', (e) => { if (img && lastType === 'mouse') toggle(e.clientX, e.clientY); }); // touch has its own double tap above
  new ResizeObserver(() => paint()).observe(stage);

  // ---- sound
  const setSnd = () => {
    const on = vid && !vid.muted;
    snd.innerHTML = `${SPK(on)}<span>${on ? 'Sound off' : 'Sound on'}</span>`;
    snd.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on');
    snd.classList.toggle('is-muted', !on);
  };
  snd.addEventListener('click', () => {
    if (!vid) return;
    if (vid.muted) {
      if (!vid.dataset.heard && vid.currentTime > 1) vid.currentTime = 0; // first time: from the top
      vid.dataset.heard = '1';
      vid.muted = false; soundOn = true;
      vid.play().catch(() => {});
    } else { vid.muted = true; soundOn = false; }
    setSnd();
  });

  const show = () => {
    const f = list[idx];
    z = { s: 1, x: 0, y: 0 }; pts.clear(); drag = pinch = lastTap = null;
    stage.classList.remove('is-zoomed', 'is-panning');
    const label = esc(f.p.name + ': ' + f.cap);
    stage.innerHTML = f.type === 'image'
      ? `<img src="${f.src}" alt="${label}" draggable="false">`
      : `<video src="${f.sound || f.src}" poster="${f.poster}" ${RM ? 'controls' : 'autoplay'} ${f.sound ? 'controls' : ''} muted loop playsinline aria-label="${label}"></video>`;
    img = stage.querySelector('img'); vid = stage.querySelector('video');
    tools.hidden = !img; snd.hidden = !(vid && f.sound);
    if (img) {
      pct.textContent = '100%'; zout.disabled = pct.disabled = true; zin.disabled = false;
      if (!img.complete) img.addEventListener('load', () => paint(), { once: true });
      // the sharp version (same framing, more pixels) takes over once it has loaded
      if (f.hd) { const hi = new Image(); hi.onload = () => { if (img && img.isConnected && list[idx] === f) { img.src = f.hd; paint(); } }; hi.src = f.hd; }
    }
    if (vid && f.sound) {
      vid.addEventListener('volumechange', setSnd);
      if (soundOn && !RM) { vid.muted = false; vid.dataset.heard = '1'; vid.play().catch(() => { vid.muted = true; vid.play().catch(() => {}); setSnd(); }); }
      setSnd();
    }
    cap.innerHTML = `<span class="viewer__text">${esc(f.cap)}</span><span class="viewer__count">${esc(f.p.name)}, ${idx + 1} of ${list.length}</span>`;
    ctx.setTitle(f.name);
    // warm the next one so stepping through feels instant
    const n = list[(idx + 1) % list.length];
    if (n && n.type === 'image') { const im = new Image(); im.src = n.src; }
  };
  const step = (d) => { idx = (idx + d + list.length) % list.length; show(); };
  body.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => step(+b.dataset.d)));
  ctx.step = step;
  show();
}

// A case study, inside the OS: the real page in a window (desk) or a full-screen sheet (phone).
// Same origin, so the window can follow the page's title as you click through to the next project.
function casestudy(body, { p }, ctx) {
  const host = location.host.replace(/^www\./, '');
  body.innerHTML = `<div class="cs">
    <div class="cs__bar"><span class="cs__url" title="${esc(host + p.url)}"><i aria-hidden="true"></i><span>${esc(host)}<b>${esc(p.url)}</b></span></span>
      <a class="cs__out" href="${p.url}" target="_blank" rel="noopener">Open in a new tab</a></div>
    <div class="cs__frame"><iframe src="${p.url}" title="${esc(p.name)} case study"></iframe><p class="cs__load" role="status">Opening ${esc(p.name)}</p></div>
  </div>`;
  const frame = body.querySelector('iframe'), load = body.querySelector('.cs__load'), url = body.querySelector('.cs__url'), out = body.querySelector('.cs__out');
  ctx.setTitle(`${p.name} case study`);
  frame.addEventListener('load', () => {
    load.hidden = true;
    try {
      const w = frame.contentWindow, path = w.location.pathname.replace(/\/$/, '') || '/';
      const t = (w.document.title || '').split(' | ')[0].trim();
      if (t) ctx.setTitle(t);
      url.title = host + path;
      url.querySelector('b').textContent = path;
      out.href = path;
      // clicks inside the page don't reach the window, so pass them on (focus, closing menus)
      w.addEventListener('pointerdown', () => frame.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      w.addEventListener('keydown', (e) => { if (e.key === 'Escape') frame.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    } catch (e) { /* not same origin: leave the title as it is */ }
  });
  // links the page hands up (it can't leave the window by itself)
  const onMsg = (e) => {
    if (!frame.isConnected) return removeEventListener('message', onMsg);
    if (e.source !== frame.contentWindow || e.origin !== location.origin || !e.data || e.data.aos !== 'link') return;
    const u = new URL(e.data.href, location.origin);
    if (u.pathname === '/site' && (!u.hash || u.hash === '#work')) ctx.open('work', {}, frame);
    else if (u.pathname !== '/') location.href = u.href;
  };
  addEventListener('message', onMsg);
  ctx.focusTarget = frame;
}

// DOOM.exe: the 1993 shareware episode, unmodified, running in a DOS emulator (js-dos) inside a window.
// It needs a keyboard, so on the phone it only says where to play it.
function doom(body, _o, ctx) {
  if (ctx.mode !== 'desk') {
    body.innerHTML = `<div class="doom-note">${flame()}<h2>DOOM needs a keyboard.</h2><p>Open this site on a computer and DOOM.exe runs the 1993 shareware episode right inside Angel OS, music and all.</p></div>`;
    return;
  }
  const keys = [['Arrows', 'move'], ['Ctrl', 'fire'], ['Space', 'open'], ['Shift', 'run'], ['1 to 7', 'weapons'], ['Esc', 'menu']];
  body.innerHTML = `<div class="doom">
    <div class="doom__screen"><iframe src="/os/doom/index.html" title="DOOM, the 1993 shareware episode" allow="autoplay; fullscreen"></iframe></div>
    <div class="doom__bar"><ul class="doom__keys" aria-label="Controls">${keys.map(([k, v]) => `<li><kbd>${k}</kbd> ${v}</li>`).join('')}</ul>
      <a class="doom__credit" href="https://github.com/caiiiycuk/js-dos" target="_blank" rel="noopener">Shareware DOOM by id Software, on js-dos</a></div>
  </div>`;
  const frame = body.querySelector('iframe');
  frame.addEventListener('load', () => {
    try {
      const w = frame.contentWindow;
      // clicks inside the game don't reach the window, so pass them on (focus, closing menus)
      w.addEventListener('pointerdown', () => frame.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
      w.focus();
    } catch (e) { /* not same origin */ }
  });
  // rest while the window is minimised
  const win = body.closest('.win');
  if (win) new MutationObserver(() => {
    if (!frame.isConnected) return;
    const cmd = win.classList.contains('is-min') ? 'pause' : 'resume';
    if (cmd !== frame.dataset.state) { frame.dataset.state = cmd; frame.contentWindow && frame.contentWindow.postMessage({ aos: 'doom', cmd }, location.origin); }
  }).observe(win, { attributes: true, attributeFilter: ['class'] });
  ctx.focusTarget = frame;
}

const LEDE = 'I design brand identities that work flat, in 3D and in motion: the mark, the type, the app and the film, all from one idea.';

const label = (p) => (p.status ? `${p.sector}, ${p.status}` : p.sector);

// The portrait: drawn in dots, and the dots open into the photo on hover, on tap and from the keyboard
const portrait = (sizes) => {
  const pic = (o, cls) => `<picture class="${cls}"><source type="image/avif" srcset="${o.avif}" sizes="${sizes}"><img src="${o.webp.split(' ')[0]}" srcset="${o.webp}" sizes="${sizes}" alt="" width="828" height="828" decoding="async" draggable="false"></picture>`;
  return `<button type="button" class="me" aria-pressed="false" aria-label="Show Angel’s photo">${pic(DATA.portrait.dots, 'me__dots')}${pic(DATA.portrait.photo, 'me__photo')}</button>`;
};
function wirePortrait(body) {
  const b = body.querySelector('.me');
  let by = '';
  // hover goes by the pointer, not by what the browser says about the screen: a touch laptop can have a mouse too
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') b.classList.add('is-over'); });
  b.addEventListener('pointerleave', () => b.classList.remove('is-over'));
  b.addEventListener('pointerdown', (e) => { by = e.pointerType; });
  // only a tap or a key press keeps the photo on
  b.addEventListener('click', () => { if (by !== 'mouse') b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); by = ''; });
}

function about(body, _o, ctx) {
  body.innerHTML = `<div class="about-box"><div class="about"><article class="doc">
    <h2>${esc(PERSON.name)}</h2>
    <p class="doc__role">${esc(PERSON.role)}. ${esc(PERSON.base)}.</p>
    <p>${esc(LEDE)}</p>
    <h3>Selected work</h3>
    <ul class="doc__work">${PROJECTS.map((p) => `<li><button type="button" data-open="${p.id}">${esc(p.name)}</button><span>${esc(label(p))}</span></li>`).join('')}</ul>
    <p>Ten years of logos, brand systems, 3D and motion, for founders and for studios.</p>
    <p><a href="mailto:${PERSON.email}"${ctx.mode === 'desk' ? ' data-mail=""' : ''}>${esc(PERSON.email)}</a></p>
  </article>${portrait(ctx.mode === 'desk' ? '480px' : '100vw')}</div></div>`;
  wirePortrait(body);
  body.querySelectorAll('a[data-mail]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); ctx.open('mail', {}, a); }));
  body.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => ctx.open(b.dataset.open, {}, b)));
}

// remember the choice, so the next visit opens the normal website straight away
export function goNormal() {
  try { localStorage.setItem('aos-pref', 'site'); } catch (e) {}
  location.href = NORMAL_URL;
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-switch]')) { try { localStorage.setItem('aos-pref', 'site'); } catch (err) {} } });

function contact(body, _o, ctx) {
  body.innerHTML = `<div class="card">
    <h2>${esc(PERSON.name)}</h2>
    <p>${esc(PERSON.role)}. ${esc(PERSON.base)}.</p>
    <p class="card__mail" translate="no">${esc(PERSON.email)}</p>
    <div class="os-row">
      ${mailBtn(ctx)}
      <button class="os-btn" type="button" data-a="copy">Copy email</button>
    </div>
    <div class="os-row">
      <a class="os-btn os-btn--quiet" href="${PERSON.behance}" target="_blank" rel="noopener">Behance</a>
      <a class="os-btn os-btn--quiet" href="${PERSON.linkedin}" target="_blank" rel="noopener">LinkedIn</a>
    </div></div>`;
  wireMail(body, ctx);
  body.querySelector('[data-a=copy]').addEventListener('click', () => copyEmail(ctx));
}

function mail(body, { subject = '' } = {}, ctx) {
  body.innerHTML = `<form class="mail" novalidate>
    <div class="mail__row"><span id="mail-to">To</span><span translate="no" aria-labelledby="mail-to">${esc(PERSON.email)}</span></div>
    <label class="mail__row"><span>Subject</span><input name="s" value="${esc(subject)}" placeholder="A new brand for…" autocomplete="off"></label>
    <label class="mail__msg"><span class="sr-only">Message</span><textarea name="m" placeholder="Hi Angel,"></textarea></label>
    <div class="os-row os-row--end"><button class="os-btn" type="button" data-a="copy">Copy email</button><button class="os-btn os-btn--hot" type="submit">Open in my mail app</button></div></form>`;
  const form = body.querySelector('form');
  body.querySelector('[data-a=copy]').addEventListener('click', () => copyEmail(ctx));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    location.href = `mailto:${PERSON.email}?subject=${encodeURIComponent(form.s.value.trim())}&body=${encodeURIComponent(form.m.value.trim())}`;
    ctx.say('Opening your mail app');
  });
  form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit(); });
}

// ---------------------------------------------------------------- terminal, with a small puzzle in it
// A locked route sits in the board-b folder. The code is three numbers hidden in the work itself:
// the holds in the Topout mark, the angle of the Atlas Pay ray grid and the faces of POG.
const TOPPED = () => !!store.get('topped');
const NOTE = `There's a secret route on Board B, and it's locked.
The code is three numbers. Each one is hiding somewhere in my work:

  1. One lit hold started a whole brand. How many holds make its mark?
  2. A card's mark is drawn with rays. How many degrees apart are they?
  3. A pink logo keeps changing its face. How many faces does it have?

Look through the folders on the desktop. When you have all three,
type them here with dashes between them, like this: <b>10-45-3</b>

Stuck? Type <b>hint</b>.`;
const HINTS = ['The first number is in the Topout folder. Look for the page about the logo.', 'The second is in Atlas Pay, on the page that shows how the mark is built.', 'The third is in POG. Find the page where every face shows up at once.'];
const LOCKED = 'Psst. Something on Board B is locked. Type <b>cd board-b</b> to take a look.';
const EXAMPLE = 'like this: <b>10-45-3</b>';
const HOLD = (lit) => {
  const rows = [3, 5, 5, 5, 3], out = [];
  rows.forEach((n, r) => { const pad = ' '.repeat((5 - n) * 2); out.push(pad + Array.from({ length: n }, (_, i) => (r === 0 && i === 1 && lit ? '<b>●</b>' : '●')).join(' ')); });
  return out.join('\n');
};

function terminal(body, _o, ctx) {
  body.innerHTML = `<div class="term"><p class="o">Angel OS terminal. Type <b>help</b> to see what you can do.${TOPPED() ? '' : `\n<span class="dim">${LOCKED}</span>`}</p><div class="out" aria-live="polite"></div>
    <form class="in" autocomplete="off"><label><span aria-hidden="true">angel@os <i class="cwd">~</i> %</span><input aria-label="Command" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"></label><button type="submit" class="term__go">Run</button></form></div>`;
  const out = body.querySelector('.out'), inp = body.querySelector('input'), term = body.querySelector('.term'), cwdEl = body.querySelector('.cwd');
  const print = (s) => { const d = document.createElement('p'); d.className = 'o'; d.innerHTML = s; out.appendChild(d); term.scrollTop = term.scrollHeight; };
  let cwd = '~', hintN = 0, seen = false;
  const showNote = () => { seen = true; print(ctx.mode === 'desk' ? NOTE : NOTE.replace('folders on the desktop', 'folders on the home screen')); };
  // the lock takes the three numbers typed on their own (21-7.5-9, 21 7.5 9) or after "unlock"
  const tryCode = (raw) => {
    if (TOPPED()) return print('Already unlocked. You topped out :)\n<span class="dim">Want to play again? Type <b>relock</b>.</span>');
    const parts = raw.replace(/,/g, '.').replace(/[°º]/g, '').split(/[-\s/]+/).filter(Boolean);
    if (parts.length < 3) return print(`That's ${parts.length || 'none'} of the three numbers. Type all three with dashes between them, ${EXAMPLE}`);
    const ok = [parts[0] === '21', ['7.5', '7.50'].includes(parts[1]), parts[2] === '9'];
    const right = ok.filter(Boolean).length;
    if (right < 3) return print(`<span class="dim">click.</span> ${right} of 3 right. Keep looking${hintN < 3 ? ', or type <b>hint</b>' : ''}.`);
    print(`\n${HOLD(true)}\n\n<b>You topped out.</b> Not many people find this.\nA file just appeared on your ${ctx.mode === 'desk' ? 'desktop' : 'home screen'}.`);
    store.set('topped', true);
    document.dispatchEvent(new CustomEvent('aos:topped'));
  };
  const hist = store.get('history') || [];
  let hi = hist.length;
  const setCwd = (c) => { cwd = c; cwdEl.textContent = c; };
  const FILES = { '~': ['work/', 'board-b/', 'about.txt', 'contact.vcf'], '~/board-b': ['note.txt', 'route.lock'], '~/work': ['topout/', 'atlas-pay/', 'pog/', 'one-face-six-words/'] };
  const cmds = {
    help: () => print('<b>ls</b>            list the files here\n<b>cd</b> <i>dir</i>        change folder\n<b>cat</b> <i>file</i>      read a file\n<b>open</b> <i>name</i>     topout | atlas | pog | posters | about | contact\n<b>whoami</b>        who made this\n<b>email</b>         write to Angel\n<b>site</b>          switch to the normal website\n<b>history</b>, <b>date</b>, <b>clear</b>, <b>exit</b>\n\n<span class="dim">Not every command is on this list.\nPsst. There\'s a secret route locked on Board B. Type <b>cd board-b</b> to start.</span>'),
    ls: (a) => {
      const here = FILES[cwd] || [];
      print(((a.includes('-a') ? ['.', '..'] : []).concat(here)).join('   ') || '(empty)');
    },
    cd: (a) => {
      const t = (a || '~').replace(/\/$/, '').replace(/^(~\/)?\.(?=board-b)/, '$1');
      if (t === '~' || t === '..' || t === '/') return setCwd('~');
      const full = t.startsWith('~') ? t : (cwd === '~' ? '~/' : cwd + '/') + t;
      if (FILES[full]) { setCwd(full); if (full === '~/board-b') { print('note.txt   route.lock\n<span class="dim">opening note.txt</span>'); showNote(); } return; }
      if (t.replace('work/', '') === 'one-face-six-words') { ctx.open('mai'); return print('opened it in a window'); }
      if (['topout', 'atlas-pay', 'atlas', 'pog'].includes(t.replace('work/', ''))) { ctx.open(t.includes('pog') ? 'pog' : t.includes('atlas') ? 'atlas' : 'topout'); return print('opened it in a window'); }
      print(`cd: no such folder: ${esc(t)}`);
    },
    cat: (a) => {
      const f = (a || '').replace(/^\.\/|^~?\/?board-b\//, '');
      if (cwd === '~/board-b' || /board-b\//.test(a) || f === 'note.txt' || f === 'route.lock') {
        if (f === 'note.txt') return showNote();
        if (f === 'route.lock') return print(TOPPED() ? 'unlocked. you topped out.' : `locked. It wants the three numbers from note.txt, ${EXAMPLE}`);
      }
      if (f === 'about.txt') return print(`${esc(PERSON.name)}\n${esc(PERSON.role)}. ${esc(PERSON.base)}.\n\n${esc(LEDE)}`);
      if (f === 'contact.vcf') return print(`BEGIN:VCARD\nFN:${esc(PERSON.name)}\nEMAIL:${esc(PERSON.email)}\nURL:${esc(PERSON.behance)}\nEND:VCARD`);
      print(`cat: ${esc(a || '')}: no such file`);
    },
    open: (a) => { if (/^\.?board-b\/?$/.test(a)) return cmds.cd('board-b'); if (a === 'posters' || a === 'one-face-six-words') return ctx.open('mai'); const ok = ['topout', 'atlas', 'pog', 'about', 'contact', 'work'].includes(a); ok ? ctx.open(a) : print(`nothing called "${esc(a || '')}". Try: topout, atlas, pog, posters, about, contact`); },
    whoami: () => print(`${esc(PERSON.name)}. ${esc(PERSON.role)}. ${esc(PERSON.base)}.`),
    email: () => { print(esc(PERSON.email)); ctx.open('mail'); },
    contact: () => cmds.email(),
    site: () => { print('switching…'); goNormal(); },
    date: () => print(esc(new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' }).format(new Date()))),
    clear: () => { out.innerHTML = ''; },
    history: () => print(hist.slice(-20).map((h, i) => `${String(i + 1).padStart(3)}  ${esc(h)}`).join('\n') || '(nothing yet)'),
    exit: () => ctx.close ? ctx.close() : print('bye'),
    pwd: () => print(cwd.replace('~', '/home/angel')),
    echo: (a, rest) => print(esc([a, rest].filter(Boolean).join(' '))),
    hint: (a) => {
      if (TOPPED()) return print('you already topped out.');
      if (!seen && hintN === 0 && !a) return print('Start with <b>cd board-b</b>. There\'s a note in there.');
      const pick = /^[123]$/.test(a) ? +a - 1 : null;
      if (pick === null && hintN >= 3) return print(`No more hints, that was all three. See one again with <b>hint 1</b>, <b>hint 2</b> or <b>hint 3</b>.\n<span class="dim">Then type the three numbers with dashes, ${EXAMPLE}</span>`);
      const k = pick ?? hintN;
      print(`hint ${k + 1} of 3: ${esc(HINTS[k])}\n<span class="dim">${pick === null && k < 2 ? 'Type <b>hint</b> again for the next one.' : `Then type the three numbers with dashes, ${EXAMPLE}`}</span>`);
      if (pick === null) hintN++;
    },
    unlock: (a, rest) => tryCode([a, rest].filter(Boolean).join(' ')),
    relock: () => { if (!TOPPED()) return print('It\'s already locked.'); store.set('topped', false); hintN = 0; print('Locked again. Reload the page to start over.'); },
    sudo: (a, rest) => { if ((a + ' ' + rest).includes('hire')) { print('Permission granted.'); ctx.open('mail', { subject: 'Project enquiry' }); } else print('nice try'); },
    hire: () => print('did you mean <b>sudo hire angel</b>?'),
    rm: () => print('Nice try. Everything here is load-bearing.'),
    vim: () => print('You are now stuck in vim. Forever. (type :q)'),
    ':q': () => print('See? Easy.'),
    ping: () => print('pong'),
    coffee: () => print('   ( (\n    ) )\n  ........\n  |      |]\n  \\      /\n   `----\'   brewing… the work will wait.'),
    climb: () => print('You flashed a V0. Board B is still locked though.'),
    hello: () => print('hi :)'),
    hi: () => print('hello :)')
  };
  const NAMES = Object.keys(cmds).filter((c) => !c.startsWith(':'));
  const run = (raw) => {
    print(`<span class="pr">angel@os ${esc(cwd)} %</span> ${esc(raw)}`);
    if (!raw) return;
    hist.push(raw); store.set('history', hist.slice(-50)); hi = hist.length;
    const [c, a = '', ...rest] = raw.trim().split(/\s+/);
    const fn = cmds[c.toLowerCase()];
    if (fn) return fn(a.toLowerCase(), rest.join(' ').toLowerCase());
    if (/^[\d\s.,°º/-]+$/.test(raw)) return tryCode(raw);
    print(`command not found: ${esc(c)}. Try <b>help</b>.`);
  };
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi] || ''; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const v = inp.value;
      if (!v.includes(' ')) { const m = NAMES.filter((n) => n.startsWith(v)); if (m.length === 1) inp.value = m[0] + ' '; else if (m.length) print(m.join('   ')); }
    }
  });
  // a form, so Enter on a keyboard and Send/Go on a phone keyboard (or the Run button) all run the command
  body.querySelector('form.in').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = inp.value.trim(); inp.value = ''; run(raw);
    inp.focus({ preventScroll: true });
    requestAnimationFrame(() => inp.scrollIntoView({ block: 'nearest' }));
  });
  term.addEventListener('click', (e) => { if (!e.target.closest('button') && !getSelection().toString()) inp.focus(); });
  ctx.focusTarget = inp;
}


// the reward: a celebration GIF, played from GIPHY (with credit), a different one each time
const GIFS = [
  { id: 'Ae7SI3LoPYj8Q', w: 480, h: 290, alt: 'The Wolf of Wall Street: the office bangs the table, chanting one of us' },
  { id: 'WUmwGKySIjs8L7oYn9', w: 480, h: 480, alt: 'Matthew McConaughey slowly applauding' },
  { id: 'BPJmthQ3YRwD6QqcVD', w: 480, h: 270, alt: 'The Great Gatsby: Leonardo DiCaprio raises a glass as fireworks go off' },
  { id: '8VrtCswiLDNnO', w: 258, h: 148, alt: 'The Office: a celebration' }
];
const GIF_PAGE = { Ae7SI3LoPYj8Q: 'nhl-minnesota-wild-welcome-home-Ae7SI3LoPYj8Q', WUmwGKySIjs8L7oYn9: 'TheGentlemen-clapping-applause-mcconaughey-WUmwGKySIjs8L7oYn9', BPJmthQ3YRwD6QqcVD: 'HBOMax-hbomax-the-great-gatsby-2013-thegreatgatsbyonhbomax-BPJmthQ3YRwD6QqcVD', '8VrtCswiLDNnO': 'the-office-nbc-8VrtCswiLDNnO' };
let gifN = Math.floor(Math.random() * GIFS.length);
const gifHtml = (g) => `<div class="gif" style="aspect-ratio:${g.w} / ${g.h};width:min(100%, ${Math.round((240 * g.w) / g.h)}px)">
    <video src="https://media.giphy.com/media/${g.id}/giphy.mp4" poster="https://media.giphy.com/media/${g.id}/giphy_s.gif" ${RM ? 'controls' : 'autoplay'} muted loop playsinline aria-label="${esc(g.alt)}"></video></div>`;

function topped(body, _o, ctx) {
  body.innerHTML = `<article class="doc doc--note">
    <figure class="gif-wrap"><div class="gif-slot">${gifHtml(GIFS[gifN])}</div>
      <figcaption class="gif-cap"><a href="https://giphy.com/gifs/${GIF_PAGE[GIFS[gifN].id]}" target="_blank" rel="noopener">via GIPHY</a><button type="button" class="gif-next">Another one</button></figcaption></figure>
    <h2>You topped out.</h2>
    <p>You found the hidden route on Board B: 21 holds, a 7.5° ray grid and 9 faces. That means you actually looked at the work, which is exactly the kind of person I like working with.</p>
    <p>Say hi with the subject “Topped out” and I’ll know you got here.</p>
    <div class="os-row">${mailBtn(ctx, 'Say hi', 'Topped out')}</div>
  </article>`;
  wireMail(body, ctx);
  body.querySelector('.gif-next').addEventListener('click', () => {
    gifN = (gifN + 1) % GIFS.length;
    const g = GIFS[gifN];
    body.querySelector('.gif-slot').innerHTML = gifHtml(g);
    body.querySelector('.gif-cap a').href = `https://giphy.com/gifs/${GIF_PAGE[g.id]}`;
  });
}

// ---------------------------------------------------------------- One Face, Six Words
// The poster series opens one poster at a time, with its Korean word; the toggle (or g) shows every poster in a grid.
const ICON_ONE = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="4.5" y="2.5" width="7" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
const ICON_GRID = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="2.5" y="2.5" width="4.5" height="4.5" rx=".8" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="2.5" width="4.5" height="4.5" rx=".8" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="2.5" y="9" width="4.5" height="4.5" rx=".8" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="4.5" height="4.5" rx=".8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
const pad2 = (n) => String(n).padStart(2, '0');

function posters(body, { idx = 0, view = 'one' } = {}, ctx) {
  const p = PROJECT_BY_ID.mai, list = p.files, words = [...new Set(list.map((f) => f.ko))];
  let i = Math.max(0, Math.min(list.length - 1, idx)), mode = view === 'grid' ? 'grid' : 'one';
  const tile = (f, k, cls) => `<button type="button" class="${cls}" data-k="${k}" aria-label="${esc(f.cap)}"><img data-src="${f.thumb}" alt="" width="${f.tw}" height="${f.th}" decoding="async">${cls === 'pv__tile' ? `<span>${esc(f.name)}</span>` : ''}</button>`;
  body.innerHTML = `<div class="pv" data-mode="${mode}">
    <div class="pv__one">
      <div class="pv__stage"><img class="pv__img" alt="" decoding="async"><button type="button" class="pv__nav pv__nav--prev" data-d="-1" aria-label="Previous poster">&larr;</button><button type="button" class="pv__nav pv__nav--next" data-d="1" aria-label="Next poster">&rarr;</button></div>
      <aside class="pv__side" aria-live="polite"><p class="pv__count"></p><p class="pv__ko" lang="ko"></p><p class="pv__en"></p><p class="pv__note"></p><p class="pv__word"></p>
        <div class="pv__foot"><a class="os-btn os-btn--hot" href="${p.url}" data-case>Read the case study</a>${ctx.mode === 'desk' ? '<p class="pv__hint">&larr; &rarr; to flip &nbsp; g for the grid</p>' : ''}</div></aside>
      <ol class="pv__strip" role="list">${list.map((f, k) => `<li>${tile(f, k, 'pv__thumb')}</li>`).join('')}</ol>
    </div>
    <div class="pv__grid" hidden>
      <header class="pv__head"><div><h2>${esc(p.name)}</h2><p>${esc(p.desc)}</p></div><a class="os-btn os-btn--hot" href="${p.url}" data-case>Read the case study</a></header>
      <ul class="pv__tiles" role="list">${list.map((f, k) => `<li>${tile(f, k, 'pv__tile')}</li>`).join('')}</ul>
      <p class="pv__status">${list.length} posters. ${ctx.mode === 'desk' ? 'Click one to open it, or press g to go back.' : 'Tap one to open it.'}</p>
    </div></div>`;
  const root = body.querySelector('.pv'), img = body.querySelector('.pv__img'), side = body.querySelector('.pv__side');
  const one = body.querySelector('.pv__one'), grid = body.querySelector('.pv__grid'), strip = body.querySelector('.pv__strip');
  const thumbs = [...strip.querySelectorAll('.pv__thumb')];
  const toggle = document.createElement('div');
  toggle.className = 'pv-toggle';
  toggle.setAttribute('role', 'group');
  toggle.setAttribute('aria-label', 'View');
  toggle.innerHTML = `<button type="button" data-v="one" aria-label="One poster at a time">${ICON_ONE}</button><button type="button" data-v="grid" aria-label="All posters in a grid">${ICON_GRID}</button>`;
  if (ctx.tools) ctx.tools(toggle); else root.prepend(toggle);

  const preload = (k) => { const f = list[(k + list.length) % list.length]; const im = new Image(); im.srcset = f.srcset; im.sizes = '520px'; };
  const show = (k) => {
    i = (k + list.length) % list.length;
    const f = list[i];
    img.srcset = f.srcset; img.sizes = '(max-width: 760px) 90vw, 520px'; img.src = f.src; img.alt = f.alt;
    side.querySelector('.pv__count').textContent = `${pad2(i + 1)} / ${pad2(list.length)}`;
    side.querySelector('.pv__ko').textContent = f.ko;
    side.querySelector('.pv__en').textContent = f.en;
    side.querySelector('.pv__note').textContent = f.note;
    side.querySelector('.pv__word').textContent = `Word ${words.indexOf(f.ko) + 1} of ${words.length}`;
    thumbs.forEach((t, k2) => { if (k2 === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    const t = thumbs[i];
    if (t && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: t.parentElement.offsetLeft - strip.clientWidth / 2 + t.offsetWidth / 2, behavior: RM ? 'auto' : 'smooth' });
    preload(i + 1); preload(i - 1);
  };
  const setMode = (m) => {
    mode = m;
    root.dataset.mode = m;
    one.hidden = m !== 'one'; grid.hidden = m !== 'grid';
    toggle.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === m)));
    if (m === 'grid') { lazyImages(grid); const cur = grid.querySelector(`[data-k="${i}"]`); if (cur) cur.focus({ preventScroll: false }); }
  };
  toggle.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.v)));
  body.querySelectorAll('.pv__nav').forEach((b) => b.addEventListener('click', () => show(i + +b.dataset.d)));
  thumbs.forEach((b) => b.addEventListener('click', () => show(+b.dataset.k)));
  grid.querySelectorAll('.pv__tile').forEach((b) => b.addEventListener('click', () => { setMode('one'); show(+b.dataset.k); }));
  body.querySelectorAll('[data-case]').forEach((a) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); ctx.open('case', { p }, a); }));
  // phones: swipe sideways to flip
  const stage = body.querySelector('.pv__stage');
  let sx = null, sy = 0;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
  stage.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) show(i + (dx < 0 ? 1 : -1)); });
  stage.addEventListener('pointercancel', () => { sx = null; });
  ctx.step = (d) => { if (mode === 'one') show(i + d); };
  ctx.key = (e) => { if (e.key === 'g' || e.key === 'G') { setMode(mode === 'one' ? 'grid' : 'one'); return true; } return false; };
  lazyImages(strip);
  show(i);
  setMode(mode);
}

function info(body, { file, p } = {}, ctx) {
  const proj = p || (file && file.p);
  const rows = file
    ? [['Kind', file.type === 'video' ? 'Video loop' : 'Image'], ['Project', proj.name], ['Size', `${file.w} × ${file.h}`], ['Position', proj.kind === 'posters' ? `Poster ${proj.files.indexOf(file) + 1} of ${proj.files.length}` : `${file.n} of ${proj.files.length} in the Behance presentation`]]
    : [['Kind', proj.kind === 'posters' ? 'Poster series' : 'Folder'], ['Sector', label(proj)], ['Items', String(proj.files.length)], ['Case study', proj.url]];
  ctx.setTitle(`${file ? file.name : proj.name} info`);
  body.innerHTML = `<div class="info"><div class="info__head">${file ? `<img src="${file.thumb}" alt="">` : glyph(proj.kind === 'posters' ? 'posters' : 'folder', { p: proj })}<h2>${esc(file ? file.cap : proj.name)}</h2></div>
    <dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`;
}

// Welcome: the work first, as four pictures, then who made it. Laid out to fit a small laptop without scrolling.
function welcome(body, _o, ctx) {
  body.innerHTML = `<div class="hello-box"><div class="hello">
    <div class="hello__left">
      <ul class="hello__work" role="list">${PROJECTS.map((p) => `<li><button type="button" data-open="${p.id}"><span class="hello__pic"${p.cover.srcset ? '' : ' style="--py:100%"'}><img src="${p.cover.src}"${p.cover.srcset ? ` srcset="${p.cover.srcset}" sizes="240px"` : ''} alt="" width="480" height="270" decoding="async"></span><span class="hello__name">${esc(p.name)}</span><span class="hello__sector">${esc(p.sector)}</span></button></li>`).join('')}</ul>
      <button type="button" class="hello__more" data-open="gallery"><span class="dock-capsule" aria-hidden="true"><i></i><i></i></span><span class="hello__name">gallery.exe</span><span class="hello__sector">${DATA.gallery.items.length} more pieces</span></button>
    </div>
    <div class="hello__side">
      <h1 class="hello__title">Hi, I’m Angel.</h1>
      <p class="hello__lede">${esc(LEDE)}</p>
      <div class="os-row">
        ${mailBtn(ctx)}
        <button class="os-btn" type="button" data-a="copy">Copy email</button>
      </div>
      <div class="hello__me">${portrait('176px')}<p class="hello__open">Open to new projects and roles</p></div>
      <p class="hello__alt">Prefer a normal website? <a href="${NORMAL_URL}" data-switch>Switch to it</a></p>
    </div>
  </div></div>`;
  body.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => ctx.open(b.dataset.open, {}, b)));
  wireMail(body, ctx);
  wirePortrait(body);
  body.querySelector('[data-a=copy]').addEventListener('click', () => copyEmail(ctx));
}
// the four pictures load while the boot text runs, so the window opens complete
export const warmWelcome = () => PROJECTS.forEach((p) => { const i = new Image(); if (p.cover.srcset) { i.sizes = '240px'; i.srcset = p.cover.srcset; } i.src = p.cover.src; });

// ---------------------------------------------------------------- registry
// size = desktop window size; narrow = the size to use when the screen can't fit that width; route = the #hash that opens it
export const APPS = {
  welcome: { title: 'Welcome', size: [900, 512], narrow: [640, 860], route: '', build: welcome },
  work: { title: 'Work', size: [880, 600], route: 'work', build: (b, o, c) => folder(b, { name: 'Work' }, c) },
  topout: { title: 'Work / Topout', size: [880, 620], route: 'topout', build: (b, o, c) => folder(b, { name: 'Topout' }, c) },
  atlas: { title: 'Work / Atlas Pay', size: [880, 620], route: 'atlas', build: (b, o, c) => folder(b, { name: 'Atlas Pay' }, c) },
  pog: { title: 'Work / POG', size: [880, 620], route: 'pog', build: (b, o, c) => folder(b, { name: 'POG' }, c) },
  mai: { title: 'One Face, Six Words', size: [1000, 730], route: 'one-face-six-words', build: posters, dark: true },
  viewer: { title: '', size: [960, 660], build: viewer, dark: true },
  about: { title: 'about.txt', size: [920, 576], route: 'about', build: about },
  contact: { title: 'contact.vcf', size: [460, 380], route: 'contact', build: contact },
  mail: { title: 'New message', size: [560, 440], build: mail },
  term: { title: 'Terminal', size: [660, 420], route: 'terminal', build: terminal, dark: true },
  topped: { title: 'topped-out.txt', size: [500, 660], build: topped },
  info: { title: 'Info', size: [380, 360], build: info },
  gallery: { title: 'gallery.exe', size: [1120, 740], route: 'gallery', build: gallery },
  case: { title: 'Case study', size: [1180, 800], build: casestudy, dark: true },
  doom: { title: 'DOOM.exe', size: [880, 744], route: 'doom', build: doom, dark: true }
};
// folder windows share one slot on the desktop, so opening Atlas Pay reuses an open Topout window
export const SLOT = { work: 'folder', topout: 'folder', atlas: 'folder', pog: 'folder' };
export const ROUTES = Object.fromEntries(Object.entries(APPS).filter(([, a]) => a.route).map(([id, a]) => [a.route, id]));
