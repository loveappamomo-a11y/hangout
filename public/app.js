import { MOODS } from './moods.js';
// Asiaras front end — plain JS modules, no build step.
const SITE = 'Asiaras';
// Make append/prepend skip null/false so conditional children never print "null".
for (const proto of [Element.prototype, DocumentFragment.prototype]) {
  for (const fn of ['append', 'prepend']) {
    const orig = proto[fn];
    proto[fn] = function (...nodes) { return orig.apply(this, nodes.filter((n) => n != null && n !== false)); };
  }
}
const MAX_POST = 280;

// ---------- icons (Lucide, ISC licence) ----------
const ICONS = {
  home: '<path d="M3 10.2 12 3l9 7.2V20a1 1 0 0 1-1 1h-5v-6.5H9V21H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.5-4.5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  user: '<circle cx="12" cy="8" r="4.5"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  reply: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  mask: '<path d="M2 12h20"/><path d="M5 12 7 5h10l2 7"/><circle cx="7" cy="16.5" r="2.5"/><circle cx="17" cy="16.5" r="2.5"/><path d="M9.5 16.5c1.6-1 3.4-1 5 0"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  location: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  userplus: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M19 8v6M22 11h-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  lantern: '<path d="M9 2h6"/><path d="M12 2v2.5"/><path d="M8.5 4.5h7l1.5 3.5v7l-1.5 3.5h-7L7 15V8z"/><path d="M7 11.5h10"/><path d="M10.5 21h3"/><path d="M12 18.5V21"/>',
  pass: '<path d="M4 12h12"/><path d="m12 6 6 6-6 6"/><path d="M20 5v14"/>',
  keep: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/><path d="M9.5 9.5 11 11l3.5-3.5"/>',
  moodic: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.2 1.5 3.5 1.5 3.5-1.5 3.5-1.5"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M10.7 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.4 3.4M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
  poll: '<path d="M3 3v18h18"/><path d="M7 16v-5"/><path d="M12 16V8"/><path d="M17 16v-8"/>',
  roof: '<path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M9 21v-5h6v5"/><path d="M12 5V2"/><path d="M10.5 2h3"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  arrowup: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  newmsg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h8"/><path d="M18 2v6M15 5h6"/>',
};
function icon(name, size) {
  const s = document.createElement('span');
  s.className = 'icon';
  s.setAttribute('aria-hidden', 'true');
  if (size) { s.style.width = size + 'px'; s.style.height = size + 'px'; }
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  return s;
}

// ---------- DOM helpers ----------
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const $ = (s, r = document) => r.querySelector(s);
const clear = (el) => { el.replaceChildren(); return el; };
const stop = (e) => e.stopPropagation();

// ---------- API ----------
async function api(path, { method = 'GET', body } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body ?? {}); }
  let res;
  try { res = await fetch(path, opts); } catch { throw Object.assign(new Error('You seem to be offline. Check your connection.'), { status: 0 }); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status });
  return data;
}

// ---------- feedback ----------
let toastTimer;
function toast(msg, isError = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 2800);
}
const fail = (x) => toast(x.message, true);

// ---------- formatting ----------
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function ago(ms) {
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 5) return 'now';
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  const d = new Date(ms), n = new Date();
  return `${MONTHS[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== n.getFullYear() ? ', ' + d.getFullYear() : ''}`;
}
function agoPhrase(ms) { const a = ago(ms); return a === 'now' ? 'just now' : /\d[smhd]$/.test(a) ? a + ' ago' : 'on ' + a; }
function partOfDay() { const hr = new Date().getHours(); return hr >= 5 && hr < 12 ? 'This morning' : hr >= 12 && hr < 18 ? 'This afternoon' : 'Tonight'; }
function fullTime(ms) {
  const d = new Date(ms);
  return `${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString();
}
const plural = (n, w) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`;

function avatar(u, size = 40) {
  const style = { width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.42) + 'px' };
  if (u.anon) return h('span', { class: 'avatar anon', style, role: 'img', 'aria-label': 'Masked member' }, icon('mask'));
  const el = h('span', { class: 'avatar', style: { ...style, background: u.avatar ? 'var(--card-3)' : u.accent || 'var(--brand)' } });
  if (u.avatar) el.append(h('img', { src: u.avatar, alt: '', width: size, height: size, loading: 'lazy', decoding: 'async' }));
  else el.append((u.display_name || u.username || '?').trim().charAt(0));
  return el;
}
const adminBadge = (u) => (u.admin ? h('span', { class: 'badge-admin', title: `${SITE} admin`, 'aria-label': 'Admin' }, icon('shield')) : null);

function rich(text, links = true) {
  if (!links) return document.createTextNode(text);
  const frag = document.createDocumentFragment();
  const re = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])|(^|[^\w&])#(\w{2,30})|(^|[^\w])@(\w{3,20})/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m[1]) {
      frag.append(text.slice(last, m.index));
      const shown = m[1].replace(/^https?:\/\/(www\.)?/, '');
      frag.append(h('a', { href: m[1], target: '_blank', rel: 'noopener noreferrer nofollow ugc', onclick: stop }, shown.length > 32 ? shown.slice(0, 31) + '…' : shown));
    } else if (m[3]) {
      frag.append(text.slice(last, m.index) + m[2]);
      frag.append(h('a', { href: '#/explore?q=' + encodeURIComponent('#' + m[3]), onclick: stop }, '#' + m[3]));
    } else {
      frag.append(text.slice(last, m.index) + m[4]);
      frag.append(h('a', { href: '#/u/' + m[5], onclick: stop }, '@' + m[5]));
    }
    last = re.lastIndex;
  }
  frag.append(text.slice(last));
  return frag;
}

// ---------- images ----------
const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
async function prepareImage(file, maxDim, maxBytes) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Choose a PNG, JPEG, WebP or GIF image.');
  const raw = await readFile(file);
  if (file.type === 'image/gif' && file.size <= maxBytes) return raw;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That image couldn’t be read.')); i.src = raw; });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  // Keep transparency for PNG/WebP sources by encoding WebP when the browser supports it.
  const type = /png|webp/.test(file.type) && c.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  for (const q of [0.88, 0.78, 0.66, 0.5]) {
    const out = c.toDataURL(type, q);
    if (out.length * 0.75 <= maxBytes) return out;
  }
  throw new Error('That image is too large.');
}
function pickFile() {
  return new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', style: { display: 'none' } });
    inp.addEventListener('change', () => { resolve(inp.files[0] || null); inp.remove(); });
    inp.addEventListener('cancel', () => { resolve(null); inp.remove(); });
    document.body.append(inp);
    inp.click();
  });
}

// Re-encode an image through a canvas (drops any embedded metadata; GIFs become still).
async function flatten(dataUrl) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  c.getContext('2d').drawImage(img, 0, 0);
  for (const q of [0.88, 0.75, 0.6, 0.45]) { const out = c.toDataURL('image/jpeg', q); if (out.length * 0.75 <= 850e3) return out; }
  throw new Error('That image is too large.');
}

// ---------- moods (Asiaras-only; colours tested for contrast in test/contrast.test.mjs) ----------
const moodVars = (m) => ({ '--mood': MOODS[m].color, '--mood-day': MOODS[m].day, '--mood-night': MOODS[m].night });
const moodChip = (m, extra = {}) => (MOODS[m] ? h('span', { class: 'mood-chip', style: moodVars(m), ...extra }, h('i', { 'aria-hidden': 'true' }), MOODS[m].label) : null);

// Show/hide toggle for password boxes. Call after the form is built.
function addPasswordToggles(root) {
  for (const inp of root.querySelectorAll('input[type=password]')) {
    const field = inp.closest('.field');
    if (!field || field.querySelector('.pw-toggle')) continue;
    field.classList.add('has-toggle');
    const b = h('button', { type: 'button', class: 'pw-toggle', 'aria-label': 'Show password', 'aria-pressed': 'false', title: 'Show password' }, icon('eye'));
    b.addEventListener('click', () => {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', String(show));
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      b.title = show ? 'Hide password' : 'Show password';
      clear(b).append(icon(show ? 'eyeoff' : 'eye'));
      inp.focus();
    });
    field.append(b);
  }
}

// Shows a recovery code once, with copy + "I've saved it".
function showRecoveryCode(code, { title = 'Save your recovery code', intro } = {}) {
  return new Promise((resolve) => {
    const m = $('#modal');
    const copyBtn = h('button', { type: 'button', class: 'btn btn-outline', onclick: () => navigator.clipboard?.writeText(code).then(() => { copyBtn.textContent = 'Copied'; }, () => {}) }, icon('link'), 'Copy');
    const done = h('button', { type: 'button', class: 'btn btn-brand btn-lg btn-block', onclick: () => m.close() }, 'I’ve saved it');
    clear(m).append(h('div', { style: { padding: '26px 24px 24px' } },
      h('h2', { id: 'modalTitle', style: { margin: '0 0 8px', fontSize: '22px' } }, title),
      h('p', { class: 'muted', style: { margin: '0 0 16px' } }, intro || 'If you ever forget your password, this code lets you set a new one. Asiaras doesn’t use email, so keep it somewhere safe, like a notes app or password manager. It’s only shown once.'),
      h('div', { class: 'rc-code', 'aria-label': 'Recovery code ' + code.split('').join(' ') }, code),
      h('div', { style: { display: 'flex', gap: '10px', margin: '16px 0' } }, copyBtn),
      done));
    m.onclick = null;
    m.addEventListener('cancel', (e) => e.preventDefault(), { once: true });
    m.addEventListener('close', () => resolve(), { once: true });
    if (!m.open) m.showModal();
    done.focus();
  });
}

// Soft navigation: a view can handle a route change in place (e.g. switching tabs) instead of a full re-render.
// It returns true when it handled the change. Reset on every full render.
// Keep a container's height while its content is swapped, so the page doesn't jump.
function holdHeight(box, ms = 1500) {
  box.style.minHeight = box.offsetHeight + 'px';
  clearTimeout(box._hold);
  box._hold = setTimeout(() => { box.style.minHeight = ''; }, ms);
}
function markTabs(head, isCurrent) {
  head.querySelectorAll('.tabs a').forEach((a, i) => { if (isCurrent(a, i)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

// Rebuild a view off-screen and swap in everything except the page header (kept in place, tabs re-marked).
function softSwap(build) {
  const main = $('#main');
  const curHead = main.querySelector('.colhead');
  const temp = h('div');
  Promise.resolve(build(temp)).then(() => {
    const newHead = temp.querySelector('.colhead');
    if (curHead && newHead) {
      const newLinks = newHead.querySelectorAll('.tabs a');
      markTabs(curHead, (a, i) => newLinks[i]?.getAttribute('aria-current') === 'page');
      newHead.remove();
    }
    holdHeight(main);
    for (const c of [...main.children]) if (c !== curHead && !c.matches('h1.sr-only')) c.remove();
    main.append(...temp.childNodes);
  }).catch((x) => fail(x));
}

// ---------- state ----------
const state = { me: null, trends: null, suggest: [], route: { name: 'home' }, mood: '', softNav: null };
let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);

async function loadMe() { try { state.me = (await api('/api/me')).user; } catch { state.me = null; } }
async function loadSide() {
  const [t, s] = await Promise.all([api('/api/trends').catch(() => null), api('/api/users?suggest=1&limit=4').catch(() => ({ items: [] }))]);
  if (t) state.trends = t;
  state.suggest = s.items;
}
function requireLogin(what) {
  if (state.me) return true;
  openModal('', h('div', { class: 'modal-body', style: { textAlign: 'center', padding: '8px 28px 28px' } },
    h('div', { class: 'logo-mark', style: { margin: '0 auto 16px', width: '52px', height: '52px', fontSize: '28px' } }, 'a'),
    h('h2', { style: { fontSize: '26px', margin: '0 0 8px' } }, `Join ${SITE} to ${what}`),
    h('p', { class: 'muted', style: { margin: '0 0 22px' } }, 'It’s free. Post with your name or in Mask mode, follow people, and talk in private messages.'),
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
      h('a', { class: 'btn btn-brand btn-lg', href: '#/signup' }, 'Create account'),
      h('a', { class: 'btn btn-outline btn-lg', href: '#/login' }, 'Log in'))));
  return false;
}

// ---------- menu & modal ----------
function openMenu(anchor, items) {
  const m = $('#menu');
  clear(m).hidden = false;
  for (const it of items.filter(Boolean)) {
    m.append(h('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : null, onclick: (e) => { e.stopPropagation(); closeMenu(false); it.onClick(); } }, icon(it.icon), it.label));
  }
  const r = anchor.getBoundingClientRect();
  const w = Math.max(240, m.offsetWidth);
  m.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
  const below = r.bottom + 6, mh = m.offsetHeight;
  m.style.top = (below + mh > innerHeight - 8 ? Math.max(8, r.top - mh - 6) : below) + 'px';
  anchor.setAttribute('aria-expanded', 'true');
  m._anchor = anchor;
  m.querySelector('button')?.focus();
}
function closeMenu(refocus = true) {
  const m = $('#menu');
  if (m.hidden) return;
  m.hidden = true;
  m._anchor?.setAttribute('aria-expanded', 'false');
  if (refocus) m._anchor?.focus?.();
}
document.addEventListener('click', (e) => { if (!$('#menu').contains(e.target)) closeMenu(false); });
document.addEventListener('keydown', (e) => {
  const m = $('#menu');
  if (m.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
  if (e.key === 'Tab') closeMenu(false);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const btns = [...m.querySelectorAll('button')];
    const i = btns.indexOf(document.activeElement);
    btns[(i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length]?.focus();
  }
});
window.addEventListener('scroll', () => closeMenu(false), { passive: true });
window.addEventListener('resize', () => closeMenu(false));
const menuButton = (label, extra = {}) => h('button', { type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': label, ...extra });

function openModal(title, content, { headRight } = {}) {
  const m = $('#modal');
  clear(m).append(
    h('div', { class: 'modal-head' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => m.close() }, icon('x')),
      h('h2', { id: 'modalTitle' }, title || h('span', { class: 'sr-only' }, SITE)), headRight || null),
    content);
  if (!m.open) m.showModal();
  m.onclick = (e) => { if (e.target === m) m.close(); };
  return m;
}
const closeModal = () => $('#modal').open && $('#modal').close();
function confirmBox(title, text, okLabel, danger = true) {
  return new Promise((resolve) => {
    const m = $('#modal');
    let ok = false;
    clear(m).append(h('div', { style: { padding: '28px', maxWidth: '360px', margin: '0 auto' } },
      h('h2', { id: 'modalTitle', style: { fontSize: '22px', margin: '0 0 8px' } }, title),
      h('p', { class: 'muted', style: { margin: '0 0 24px' } }, text),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
        h('button', { type: 'button', class: 'btn btn-lg ' + (danger ? 'btn-danger' : 'btn-solid'), onclick: () => { ok = true; m.close(); } }, okLabel),
        h('button', { type: 'button', class: 'btn btn-lg btn-outline', onclick: () => m.close() }, 'Cancel'))));
    m.addEventListener('close', () => resolve(ok), { once: true });
    m.onclick = (e) => { if (e.target === m) m.close(); };
    m.showModal();
  });
}

// ---------- chrome ----------
const isActive = (key) => {
  const r = state.route;
  if (key === 'profile') return r.name === 'profile' && state.me && r.user?.toLowerCase() === state.me.username.toLowerCase();
  return r.name === key || (key === 'messages' && r.name === 'chat');
};
const badge = (n) => (n ? [h('span', { class: 'dot', 'aria-hidden': 'true' }, n > 99 ? '99+' : String(n)), h('span', { class: 'sr-only' }, `, ${n} new`)] : null);

function renderTopbar() {
  const bar = clear($('#topbar'));
  const me = state.me;
  const nav = h('nav', { class: 'topnav', 'aria-label': 'Main' },
    [['home', 'Home', '#/', 'home'], ['explore', 'Discover', '#/explore', 'compass'],
      ['rooftop', 'Rooftop', '#/rooftop', 'roof'],
      me && ['notifications', 'Alerts', '#/notifications', 'bell', me.unread], me && ['messages', 'Inbox', '#/messages', 'mail', me.unread_dm]]
      .filter(Boolean).map(([key, label, href, ic, n]) => h('a', { href, 'aria-current': isActive(key) ? 'page' : null, title: label }, icon(ic), h('span', { class: 'lbl' }, label), badge(n))));
  const q = h('input', { type: 'search', placeholder: 'Search', 'aria-label': `Search ${SITE}`, enterkeyhint: 'search' });
  const search = h('form', { class: 'top-search', role: 'search' }, icon('search'), q);
  search.addEventListener('submit', (e) => { e.preventDefault(); if (q.value.trim()) location.hash = '#/explore?q=' + encodeURIComponent(q.value.trim()); });
  const right = h('div', { class: 'top-right' }, h('a', { class: 'icon-btn mobile-search', href: '#/rooftop', 'aria-label': 'Rooftop live chat' }, icon('roof')), h('a', { class: 'icon-btn mobile-search', href: '#/explore', 'aria-label': 'Search' }, icon('search')));
  if (me) {
    right.append(search, h('button', { type: 'button', class: 'btn btn-brand', onclick: () => openCompose(), 'aria-label': 'New post' }, icon('plus'), h('span', { class: 'lbl hide-sm' }, 'Post')));
    const meBtn = menuButton('Account menu', { class: 'me-btn' });
    meBtn.append(avatar(me, 38));
    meBtn.addEventListener('click', (e) => { e.stopPropagation(); accountMenu(meBtn); });
    right.append(meBtn);
  } else {
    right.append(search, h('a', { class: 'btn btn-outline', href: '#/login' }, 'Log in'), h('a', { class: 'btn btn-brand', href: '#/signup' }, 'Join'));
  }
  bar.append(h('div', { class: 'topbar-in' },
    h('a', { class: 'logo', href: '#/', 'aria-label': `${SITE} home` }, h('span', { class: 'logo-mark', 'aria-hidden': 'true' }, 'a'), h('span', { class: 'logo-word' }, 'asiaras', h('i', null, '.'))),
    nav, right));
}
function accountMenu(anchor) {
  const me = state.me;
  const dark = document.documentElement.dataset.theme === 'dark';
  openMenu(anchor, [
    { icon: 'user', label: 'Your profile', onClick: () => { location.hash = '#/u/' + me.username; } },
    { icon: 'keep', label: 'Kept posts', onClick: () => { location.hash = '#/bookmarks'; } },
    { icon: 'mask', label: me.questions ? `Questions (${me.questions})` : 'Questions', onClick: () => { location.hash = '#/questions'; } },
    me.is_admin && { icon: 'shield', label: 'Admin', onClick: () => { location.hash = '#/admin'; } },
    { icon: dark ? 'sun' : 'moon', label: dark ? 'Switch to day' : 'Switch to night', onClick: () => setTheme(dark ? 'light' : 'dark') },
    { icon: 'settings', label: 'Settings', onClick: () => { location.hash = '#/settings'; } },
    { icon: 'logout', label: `Log out @${me.username}`, onClick: logout },
  ]);
}
function renderLeft() {
  const col = clear($('#left'));
  const me = state.me;
  if (me) {
    const cover = h('div', { class: 'cover' });
    if (me.banner) cover.style.backgroundImage = `url("${me.banner}")`;
    col.append(h('section', { class: 'card mecard' }, cover,
      h('div', { class: 'who' }, h('a', { href: '#/u/' + me.username, 'aria-label': 'Your profile' }, avatar(me, 64)),
        h('div', { class: 'name' }, h('span', null, me.display_name), adminBadge(me)), h('div', { class: 'handle' }, '@' + me.username)),
      h('div', { class: 'stats' },
        h('a', { href: '#/u/' + me.username }, h('b', null, fmt(me.posts)), h('span', null, 'Posts')),
        h('a', { href: `#/u/${me.username}/followers` }, h('b', null, fmt(me.followers)), h('span', null, 'Followers')),
        h('a', { href: `#/u/${me.username}/following` }, h('b', null, fmt(me.following)), h('span', null, 'Following')))));
  } else if (!['login', 'signup'].includes(state.route.name)) {
    col.append(h('section', { class: 'card welcome' }, h('h2', null, 'Your people are here.'),
      h('div', { class: 'pad' }, h('p', null, `Post with your name, or slip on a mask and say what you really think. ${SITE} is free.`),
        h('div', { class: 'stack' }, h('a', { class: 'btn btn-brand btn-lg', href: '#/signup' }, 'Create account'), h('a', { class: 'btn btn-outline btn-lg', href: '#/login' }, 'Log in')))));
  }
  const links = [['home', 'Home', '#/', 'home'], ['explore', 'Discover', '#/explore', 'compass'],
    me && ['notifications', 'Alerts', '#/notifications', 'bell'], me && ['messages', 'Inbox', '#/messages', 'mail'],
    ['rooftop', 'Rooftop', '#/rooftop', 'roof'], me && ['questions', 'Questions', '#/questions', 'mask'],
    me && ['bookmarks', 'Kept', '#/bookmarks', 'keep'], me && ['profile', 'Profile', '#/u/' + me.username, 'user'],
    me?.is_admin && ['admin', 'Admin', '#/admin', 'shield'], ['settings', 'Settings', '#/settings', 'settings']].filter(Boolean);
  col.append(h('nav', { class: 'card shortcuts-card', 'aria-label': 'Shortcuts' }, h('div', { class: 'shortcuts' },
    links.map(([key, label, href, ic]) => h('a', { href, 'aria-current': isActive(key) ? 'page' : null, title: label }, icon(ic), h('span', { class: 'lbl' }, label), key === 'questions' && me?.questions ? h('span', { class: 'count-pill', 'aria-label': `${me.questions} unanswered` }, String(me.questions)) : null)))));
}
function renderTabbar() {
  const bar = clear($('#tabbar'));
  const me = state.me;
  const link = (key, label, href, ic, n) => h('a', { href, 'aria-label': n ? `${label}, ${n} new` : label, 'aria-current': isActive(key) ? 'page' : null }, icon(ic), n ? h('span', { class: 'dot', 'aria-hidden': 'true' }, n > 99 ? '99+' : String(n)) : null);
  if (me) {
    bar.append(link('home', 'Home', '#/', 'home'), link('explore', 'Discover', '#/explore', 'compass'),
      h('button', { type: 'button', class: 'plus', 'aria-label': 'New post', onclick: () => openCompose() }, icon('plus')),
      link('notifications', 'Alerts', '#/notifications', 'bell', me.unread), link('messages', 'Inbox', '#/messages', 'mail', me.unread_dm));
  } else {
    bar.append(link('home', 'Home', '#/', 'home'), link('explore', 'Discover', '#/explore', 'compass'),
      h('a', { class: 'plus', href: '#/signup', 'aria-label': 'Join' }, icon('userplus')), link('login', 'Log in', '#/login', 'login'), link('settings', 'Settings', '#/settings', 'settings'));
  }
}
function renderGuestbar() {
  const g = clear($('#guestbar'));
  const show = !state.me && !['login', 'signup', 'recover'].includes(state.route.name) && !sessionStorage.getItem('guestbarClosed');
  g.classList.toggle('show', show);
  document.body.classList.toggle('has-guestbar', show);
  if (show) g.append(h('div', { class: 'inner' },
    h('div', { class: 'txt' }, h('b', null, 'Come hang out at Asiaras'), h('span', { class: 'sub' }, 'Join free. Post with your name or in Mask mode.')),
    h('a', { class: 'btn btn-outline', href: '#/login' }, 'Log in'),
    h('a', { class: 'btn btn-solid', href: '#/signup' }, 'Join'),
    h('button', { type: 'button', class: 'icon-btn', style: { color: '#fff' }, 'aria-label': 'Dismiss', onclick: () => { sessionStorage.setItem('guestbarClosed', '1'); g.classList.remove('show'); document.body.classList.remove('has-guestbar'); } }, icon('x'))));
}

function followBtn(u, onChange) {
  const b = h('button', { type: 'button' });
  const paint = () => {
    b.className = 'btn btn-follow ' + (u.is_following ? 'btn-outline following' : 'btn-solid');
    b.textContent = u.is_following ? 'Following' : 'Follow';
    b.setAttribute('aria-pressed', String(!!u.is_following));
    b.setAttribute('aria-label', `${u.is_following ? 'Unfollow' : 'Follow'} @${u.username}`);
  };
  b.addEventListener('mouseenter', () => { if (u.is_following) b.textContent = 'Unfollow'; });
  b.addEventListener('mouseleave', paint);
  b.addEventListener('click', async (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!requireLogin('follow people')) return;
    b.disabled = true;
    try {
      const r = await api(`/api/users/${encodeURIComponent(u.username)}/follow`, { method: 'POST', body: { on: !u.is_following } });
      if (r.following !== !!u.is_following && state.me) state.me.following += r.following ? 1 : -1;
      u.is_following = r.following;
      paint(); onChange?.(r.following);
    } catch (x) { fail(x); }
    b.disabled = false;
  });
  paint();
  return b;
}

function renderSide() {
  const side = clear($('#side'));
  const t = state.trends;
  const online = t?.online || [];
  side.append(h('section', { class: 'card' },
    h('h2', null, icon('sparkle'), 'Online now', state.me ? h('span', { class: 'pill', style: { marginLeft: 'auto' } }, String(online.length)) : null),
    !state.me ? h('p', { class: 'online-empty' }, h('a', { class: 'link', href: '#/login' }, 'Log in'), ' to see who’s around.') : online.length ? h('div', { class: 'online' }, online.slice(0, 12).map((u) => h('a', { href: '#/u/' + u.username, 'aria-label': `${u.display_name}, online` }, avatar(u, 56), h('span', { class: 'oname', 'aria-hidden': 'true' }, u.display_name.split(' ')[0]))))
      : h('p', { class: 'online-empty' }, 'Quiet right now. Be the one who shows up.')));
  const trends = t?.trending || [];
  if (trends.length && state.route.name !== 'explore') side.append(h('section', { class: 'card' },
    h('h2', null, icon('flame'), 'Rising tags'),
    h('div', { class: 'chips' }, trends.slice(0, 8).map((x, i) => h('a', { class: 'chip' + (i < 3 ? ' hot' : ''), href: '#/explore?q=' + encodeURIComponent('#' + x.tag) }, '#' + x.tag, h('small', null, fmt(x.count)))))));
  if (state.suggest.length) side.append(h('section', { class: 'card' },
    h('h2', null, icon('userplus'), 'People to meet'),
    h('div', { style: { paddingBottom: '6px' } }, state.suggest.map((u) => personRow(u, { button: !!state.me }))),
    h('a', { class: 'more-link', href: '#/explore?tab=people' }, 'See more people')));
  const s = t?.stats;
  side.append(h('div', { class: 'foot' },
    h('span', null, `© ${new Date().getFullYear()} ${SITE}`),
    s ? h('span', null, `${plural(s.members, 'member')} · ${plural(s.posts, 'post')}`) : null,
    h('a', { href: '#/settings' }, 'Settings'), state.me ? h('span', null, 'Keys: n post · / search · j/k move') : null));
}

function personRow(u, { button = false, bio = false } = {}) {
  const isMe = state.me && u.username === state.me.username;
  return h('a', { class: 'person', href: '#/u/' + u.username },
    avatar(u, 44),
    h('div', { class: 'who' },
      h('div', { class: 'nm' }, h('span', null, u.display_name), adminBadge(u)),
      h('div', { class: 'hd' }, '@' + u.username),
      bio && u.bio ? h('div', { class: 'bio' }, u.bio) : null),
    button && !isMe ? followBtn({ ...u, is_following: !!u.is_following }) : null);
}

function colhead({ title, sub, back = false, tabs, right } = {}) {
  const head = h('div', { class: 'colhead' });
  if (title !== undefined || back || right) {
    const row = h('div', { class: 'colhead-row' });
    if (back) row.append(h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Back', onclick: () => (history.length > 1 ? history.back() : (location.hash = '#/')) }, icon('back')));
    if (title !== undefined) row.append(h('div', { style: { flex: 1, minWidth: 0 } }, h('h1', null, title), sub ? h('div', { class: 'sub' }, sub) : null));
    if (right) row.append(right);
    head.append(row);
  }
  if (tabs) head.append(h('nav', { class: 'tabs', 'aria-label': 'Sections' }, tabs.map(([label, href, sel, onclick]) =>
    h('a', { href, 'aria-current': sel ? 'page' : null, onclick }, h('span', null, label)))));
  return head;
}

// ---------- composer ----------
function composer({ placeholder = 'What’s on your mind?', reply_to = null, quote = null, onPosted, autofocus = false, inModal = false, submitLabel } = {}) {
  const me = state.me;
  let image = null, alt = '', anon = false, mood = '';
  const avatarSlot = h('span');
  const ta = h('textarea', { 'aria-label': placeholder, rows: 1, maxlength: 400 });
  const preview = h('div');
  const note = h('div', { class: 'anon-note', hidden: true }, icon('mask'), 'Mask mode is on. Nobody, not even admins, will see it was you.');
  const R = 12, C = 2 * Math.PI * R;
  const ring = h('span', { style: { display: 'inline-flex', alignItems: 'center' }, 'aria-hidden': 'true' });
  ring.innerHTML = `<svg class="ring" viewBox="0 0 28 28"><circle class="track" cx="14" cy="14" r="${R}"/><circle class="bar" cx="14" cy="14" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 14 14)"/></svg>`;
  const num = h('span', { class: 'ring-num' });
  const sr = h('span', { class: 'sr-only', 'aria-live': 'polite' });
  const label = submitLabel || (reply_to ? 'Reply' : 'Post');
  const submit = h('button', { class: 'btn btn-brand', type: 'submit', disabled: true }, label);
  const anonBtn = h('button', { type: 'button', class: 'anon-toggle', 'aria-pressed': 'false', 'aria-label': 'Mask mode: post without your name', title: 'Post without your name' }, h('span', { class: 'knob' }), icon('mask'), h('span', { class: 'lbl' }, 'Mask mode'), h('span', { class: 'lbl-short' }, 'Mask'));
  if (me.mask_banned) anonBtn.hidden = true;
  const pollEd = reply_to || quote ? null : pollEditor();
  const pollBtn = pollEd ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Add a poll', title: 'Poll', 'aria-pressed': 'false', onclick: () => { pollEd.toggle(); pollBtn.setAttribute('aria-pressed', String(pollEd.active)); } }, icon('poll')) : null;
  const moodBtn = h('button', { type: 'button', class: 'mood-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': 'Pick a mood', title: 'Mood' });
  const paintMood = () => { clear(moodBtn).append(mood ? moodChip(mood) : h('span', { class: 'mood-empty' }, icon('moodic'), h('span', { class: 'lbl' }, 'Mood'))); moodBtn.setAttribute('aria-label', mood ? `Mood: ${MOODS[mood].label}. Change mood` : 'Pick a mood'); };
  moodBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openMenu(moodBtn, [...Object.entries(MOODS).map(([k, m]) => ({ icon: 'moodic', label: m.label + (k === mood ? ' ✓' : ''), onClick: () => { mood = k; paintMood(); ta.focus(); } })),
      mood && { icon: 'x', label: 'No mood', onClick: () => { mood = ''; paintMood(); } }]);
    [...$('#menu').querySelectorAll('button')].forEach((b, i) => { const k = Object.keys(MOODS)[i]; if (k) b.querySelector('.icon').style.color = MOODS[k].color; });
  });
  paintMood();
  const form = h('form', { class: 'composer' + (inModal ? ' in-modal' : '') });
  const paintAnon = () => {
    clear(avatarSlot).append(avatar(anon ? { anon: true } : me, 44));
    anonBtn.setAttribute('aria-pressed', String(anon));
    form.classList.toggle('masked', anon);
    note.hidden = !anon;
    ta.placeholder = anon ? (reply_to ? 'Reply in Mask mode…' : 'Say it in Mask mode…') : placeholder;
    submit.textContent = anon ? (reply_to ? 'Reply masked' : 'Post masked') : label;
  };
  anonBtn.addEventListener('click', () => { anon = !anon; paintAnon(); ta.focus(); });
  let warned = false;
  const update = () => {
    const len = [...ta.value].length;
    const left = MAX_POST - len;
    const svg = ring.querySelector('svg');
    svg.querySelector('.bar').setAttribute('stroke-dashoffset', String(C * (1 - Math.min(len, MAX_POST) / MAX_POST)));
    svg.classList.toggle('warn', left <= 20 && left >= 0);
    svg.classList.toggle('over', left < 0);
    num.textContent = left <= 20 ? String(left) : '';
    num.classList.toggle('over', left < 0);
    ring.style.visibility = len ? 'visible' : 'hidden';
    if (left < 0 && !warned) { sr.textContent = `Too long by ${-left} characters`; warned = true; }
    if (left >= 0) warned = false;
    submit.disabled = left < 0 || (!ta.value.trim() && !image);
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
  };
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !submit.disabled) form.requestSubmit(); });
  const showImage = () => {
    const altBtn = h('button', { type: 'button', class: 'btn btn-outline', style: { position: 'absolute', left: '8px', bottom: '8px', minHeight: '30px', fontSize: '12px', padding: '0 10px', background: 'rgba(14,10,23,.78)', color: '#fff', borderColor: 'transparent' } }, alt ? 'Description added' : '+ Description');
    altBtn.addEventListener('click', () => {
      const inp = h('textarea', { id: 'alt-in', maxlength: 1000, rows: 4, placeholder: ' ', value: alt });
      const save = h('button', { type: 'button', class: 'btn btn-solid' }, 'Save');
      save.addEventListener('click', () => { alt = inp.value.trim(); dlg.close(); });
      const dlg = h('dialog', { class: 'modal', 'aria-label': 'Describe this photo' },
        h('div', { class: 'modal-head' }, h('h2', null, 'Describe this photo'), save),
        h('div', { class: 'modal-body' }, h('div', { class: 'field' }, inp, h('label', { for: 'alt-in' }, 'Description')),
          h('p', { class: 'muted', style: { margin: 0, fontSize: '13px' } }, 'Helps people who use screen readers know what’s in your photo.')));
      dlg.addEventListener('close', () => { dlg.remove(); showImage(); });
      document.body.append(dlg); dlg.showModal(); inp.focus();
    });
    clear(preview).append(h('div', { class: 'attach' }, h('img', { src: image, alt: alt || 'Selected photo' }), altBtn,
      h('button', { type: 'button', 'aria-label': 'Remove photo', onclick: () => { image = null; alt = ''; clear(preview); update(); } }, icon('x', 18))));
  };
  const useFile = async (f) => { try { image = await prepareImage(f, 1600, 850e3); alt = ''; showImage(); update(); } catch (x) { fail(x); } };
  ta.addEventListener('paste', (e) => {
    const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/'));
    if (file) { e.preventDefault(); useFile(file); }
  });
  form.append(avatarSlot,
    h('div', { class: 'composer-main' }, ta, note, preview, pollEd?.el,
      quote ? quoteCard(quote, false) : null,
      h('div', { class: 'composer-tools' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Add a photo', title: 'Photo', onclick: async () => { const f = await pickFile(); if (f) useFile(f); } }, icon('image')),
        pollBtn, moodBtn, anonBtn, h('span', { class: 'spacer' }), num, ring, sr, submit)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    try {
      if (anon && image && image.startsWith('data:image/gif')) image = await flatten(image);
      const { post } = await api('/api/posts', { method: 'POST', body: { body: ta.value, image, image_alt: alt, anon, mood, reply_to: reply_to?.id, quote_of: quote?.id, poll: pollEd?.active ? pollEd.values() : undefined } });
      ta.value = ''; image = null; alt = ''; mood = ''; paintMood(); clear(preview); if (pollEd) { pollEd.reset(); pollBtn.setAttribute('aria-pressed', 'false'); }
      if (anon) { anon = false; paintAnon(); }
      update();
      onPosted?.(post);
    } catch (x) { fail(x); update(); }
  });
  paintAnon(); update();
  if (autofocus) setTimeout(() => ta.focus(), 40);
  return form;
}

let homeFeed = null;
function afterPost(p) {
  if (state.me && !p.anon && !p.reply_to) { state.me.posts += 1; renderLeft(); }
  skyRefresh?.();
}
function openCompose(quote = null) {
  if (!requireLogin('post')) return;
  openModal(quote ? 'Quote post' : 'New post', composer({ quote, autofocus: true, inModal: true, placeholder: quote ? 'Add your take' : 'What’s on your mind?', onPosted: (p) => {
    closeModal();
    toast(p.anon ? 'Posted in Mask mode' : 'Posted');
    afterPost(p);
    if (state.route.name === 'home' && homeFeed) homeFeed.addPost(p);
  } }));
}
function openReply(p, onDone) {
  if (!requireLogin('reply')) return;
  const parent = h('div', { style: { display: 'flex', gap: '12px', padding: '4px 18px 0' } },
    avatar(p.author, 40),
    h('div', { class: 'post-main' }, postHead(p, { plain: true }), p.body ? h('div', { class: 'post-body' }, rich(p.body, false)) : null,
      h('div', { class: 'replying', style: { margin: '10px 0 4px' } }, 'Replying to ', h('b', { class: 'link' }, p.author.anon ? 'a masked member' : '@' + p.author.username))));
  openModal('Reply', h('div', null, parent, composer({ reply_to: p, autofocus: true, inModal: true, placeholder: 'Write your reply', onPosted: (r) => {
    closeModal(); toast(r.anon ? 'Replied in Mask mode' : 'Reply sent'); onDone?.(r);
  } })));
}
function openEditPost(p, card) {
  const ta = h('textarea', { id: 'edit-body', maxlength: MAX_POST, rows: 4, placeholder: ' ', value: p.body });
  const cnt = h('span', { class: 'count', 'aria-hidden': 'true' }, `${[...p.body].length}/${MAX_POST}`);
  ta.addEventListener('input', () => { cnt.textContent = `${[...ta.value].length}/${MAX_POST}`; });
  const err = h('div', { class: 'form-error', role: 'alert' });
  const save = h('button', { type: 'button', class: 'btn btn-solid' }, 'Save');
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const { post } = await api('/api/posts/' + p.id, { method: 'PATCH', body: { body: ta.value } });
      closeModal(); toast('Post updated');
      const fresh = postCard(post); if (fresh && card.isConnected) card.replaceWith(fresh);
    } catch (x) { err.textContent = x.message; save.disabled = false; }
  });
  openModal('Edit post', h('div', { class: 'modal-body' }, h('div', { class: 'field' }, ta, h('label', { for: 'edit-body' }, 'Post'), cnt), err,
    h('p', { class: 'muted', style: { margin: 0, fontSize: '13px' } }, 'You can edit a post for 30 minutes after posting. People will see that it was edited.')), { headRight: save });
  setTimeout(() => ta.focus(), 40);
}

// ---------- posts ----------
function postHead(p, { plain = false, menuFor } = {}) {
  const a = p.author;
  const L = (attrs, ...kids) => (plain ? h('span', { class: attrs.class }, ...kids) : h('a', { ...attrs, onclick: stop }, ...kids));
  const head = h('div', { class: 'post-head' },
    a.anon ? h('span', { class: 'name' }, 'Anonymous') : L({ class: 'name', href: '#/u/' + a.username }, a.display_name),
    adminBadge(a),
    a.anon ? h('span', { class: 'anon-pill' }, icon('mask', 12), 'Masked') : L({ class: 'handle', href: '#/u/' + a.username, tabindex: '-1' }, '@' + a.username),
    h('span', { class: 'dot', 'aria-hidden': 'true' }, '·'),
    L({ class: 'time', href: '#/p/' + p.id, title: fullTime(p.created_at) }, h('time', { datetime: new Date(p.created_at).toISOString() }, ago(p.created_at))),
    p.edited_at ? h('span', { class: 'handle', title: 'Edited ' + fullTime(p.edited_at) }, '· edited') : null,
    p.anon && p.mine ? h('span', { class: 'mine-pill', title: 'Only you can see that this is yours' }, 'You') : null,
    p.mood ? moodChip(p.mood) : null);
  if (menuFor) {
    const more = menuButton('More options', { class: 'icon-btn more' });
    more.append(icon('more'));
    more.addEventListener('click', (e) => { e.stopPropagation(); menuFor(more); });
    head.append(more);
  }
  return head;
}

function postMenu(p, card) {
  return (anchor) => {
    const me = state.me;
    const a = p.author;
    const items = [];
    if (p.can_edit) items.push({ icon: 'pen', label: 'Edit post', onClick: () => openEditPost(p, card) });
    if (p.mine && !p.anon) {
      const pinned = me.pinned_post_id === p.id;
      items.push({ icon: 'pin', label: pinned ? 'Unpin from profile' : 'Pin to your profile', onClick: async () => {
        try { const r = await api(`/api/posts/${p.id}/pin`, { method: 'POST' }); me.pinned_post_id = r.pinned ? p.id : null; toast(r.pinned ? 'Pinned to your profile' : 'Unpinned'); } catch (x) { fail(x); }
      } });
    }
    if (p.can_delete) items.push({ icon: 'trash', danger: true, label: p.mine ? 'Delete post' : 'Delete post (admin)', onClick: async () => {
      if (!(await confirmBox('Delete this post?', 'It will be removed everywhere. Replies from other people stay up. This can’t be undone.', 'Delete'))) return;
      try { await api('/api/posts/' + p.id, { method: 'DELETE' }); card.remove(); toast('Post deleted'); if (state.route.name === 'post' && String(state.route.id) === String(p.id)) location.hash = '#/'; } catch (x) { fail(x); }
    } });
    if (me && !p.mine && !a.anon) items.push({ icon: 'ban', label: `Block @${a.username}`, onClick: async () => {
      if (!(await confirmBox(`Block @${a.username}?`, 'They won’t be able to follow or message you, and you won’t see their posts.', 'Block'))) return;
      try { await api(`/api/users/${a.username}/block`, { method: 'POST', body: { on: true } }); card.remove(); toast(`Blocked @${a.username}`); loadSide().then(renderSide); } catch (x) { fail(x); }
    } });
    if (!p.mine) items.push({ icon: 'flag', label: 'Report post', onClick: () => { if (requireLogin('report posts')) openReport(p); } });
    if (me?.is_admin && !p.mine && p.anon) items.push({ icon: 'mask', danger: true, label: 'Turn off Mask mode for this author', onClick: async () => {
      if (!(await confirmBox('Turn off Mask mode for this author?', 'Whoever wrote this won’t be able to post anonymously any more. You won’t learn who it is, and nothing changes on their profile.', 'Turn off'))) return;
      try { await api(`/api/admin/posts/${p.id}/mask-ban`, { method: 'POST' }); toast('Mask mode turned off for that author'); } catch (x) { fail(x); }
    } });
    if (me?.is_admin && !p.mine && p.anon) items.push({ icon: 'mask', label: 'Restore Mask mode for this author', onClick: async () => {
      try { await api(`/api/admin/posts/${p.id}/mask-unban`, { method: 'POST' }); toast('Mask mode restored for that author'); } catch (x) { fail(x); }
    } });
    if (me?.is_admin && !p.mine && !p.anon && !a.admin) items.push({ icon: 'shield', danger: true, label: `Suspend @${a.username}`, onClick: async () => {
      if (!(await confirmBox(`Suspend @${a.username}?`, 'They’ll be logged out, and their posts hidden until you restore the account.', 'Suspend'))) return;
      try { await api(`/api/admin/users/${a.username}/ban`, { method: 'POST', body: { on: true } }); card.remove(); toast('Account suspended'); } catch (x) { fail(x); }
    } });
    items.push({ icon: 'link', label: 'Copy link', onClick: () => copyLink(`/#/p/${p.id}`) });
    openMenu(anchor, items);
  };
}
function copyLink(path) {
  const url = location.origin + path;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ url, title: SITE }).catch(() => {}); return; }
  navigator.clipboard?.writeText(url).then(() => toast('Link copied'), () => toast(url));
}
function openReport(p) {
  const reasons = ['Spam', 'Harassment or hate', 'Violence or threats', 'Nudity or sexual content', 'Self-harm', 'Scam or misleading', 'Something else'];
  let chosen = null;
  const send = h('button', { type: 'button', class: 'btn btn-solid btn-lg btn-block', disabled: true }, 'Send report');
  const list = h('div', { class: 'choice', style: { flexDirection: 'column' }, role: 'radiogroup', 'aria-label': 'Reason' }, reasons.map((r) =>
    h('label', null, h('input', { type: 'radio', name: 'reason', value: r, onchange: () => { chosen = r; send.disabled = false; } }), r)));
  send.addEventListener('click', async () => {
    send.disabled = true;
    try { await api(`/api/posts/${p.id}/report`, { method: 'POST', body: { reason: chosen } }); closeModal(); toast('Thanks. An admin will take a look.'); }
    catch (x) { fail(x); send.disabled = false; }
  });
  openModal('Report post', h('div', { class: 'modal-body' }, h('p', { class: 'muted', style: { marginTop: 0 } }, 'What’s wrong with this post?'), list, h('div', { style: { height: '16px' } }), send));
}

function actionsRow(p) {
  const mk = (cls, ic, label, n, extra = {}) => h('button', { type: 'button', class: 'act ' + cls, 'aria-label': label, ...extra }, h('span', { class: 'bubble' }, icon(ic)), h('span', { class: 'n' }, n ? fmt(n) : ''));
  const reply = mk('reply', 'reply', `Reply (${p.replies})`, p.replies);
  const repost = mk('repost' + (p.reposted ? ' on' : ''), 'pass', `Pass it on or quote (${p.reposts})`, p.reposts, { 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Pass' });
  const like = mk('like' + (p.liked ? ' on' : ''), 'lantern', `Glow (${p.likes})`, p.likes, { 'aria-pressed': String(p.liked), title: 'Glow' });
  const mark = mk('mark' + (p.bookmarked ? ' on' : ''), 'keep', p.bookmarked ? 'Remove from Kept' : 'Keep post', 0, { 'aria-pressed': String(p.bookmarked), title: 'Keep' });
  const share = mk('share', 'share', 'Share post', 0);
  const setN = (btn, n) => { btn.querySelector('.n').textContent = n ? fmt(n) : ''; };
  repost.setAttribute('aria-pressed', String(p.reposted));
  const refreshStamp = () => { const st = row.closest('.post')?.querySelector('.stamp-counts'); if (st) st.textContent = stampText(p); };
  reply.addEventListener('click', (e) => { stop(e); openReply(p, () => { p.replies++; setN(reply, p.replies); if (state.route.name === 'post') render(); }); });
  repost.addEventListener('click', (e) => {
    stop(e);
    if (!requireLogin('pass posts on')) return;
    openMenu(repost, [
      { icon: 'pass', label: p.reposted ? 'Take back your pass' : 'Pass it on to your followers', onClick: async () => {
        try {
          const r = await api(`/api/posts/${p.id}/repost`, { method: 'POST', body: { on: !p.reposted } });
          p.reposted = r.reposted; p.reposts = r.reposts;
          repost.classList.toggle('on', r.reposted); repost.setAttribute('aria-pressed', String(r.reposted)); repost.setAttribute('aria-label', `Pass it on or quote (${r.reposts})`); setN(repost, r.reposts); refreshStamp();
          toast(r.reposted ? 'Passed on to your followers' : 'Pass taken back');
        } catch (x) { fail(x); }
      } },
      { icon: 'pen', label: 'Quote with your take', onClick: () => openCompose(p) },
    ]);
  });
  let likeBusy = false;
  like.addEventListener('click', async (e) => {
    stop(e);
    if (!requireLogin('glow posts') || likeBusy) return;
    likeBusy = true;
    const on = !p.liked;
    p.liked = on; p.likes += on ? 1 : -1;
    like.classList.toggle('on', on); like.setAttribute('aria-pressed', String(on)); setN(like, p.likes);
    if (on) { like.classList.add('pop'); setTimeout(() => like.classList.remove('pop'), 260); }
    try { const r = await api(`/api/posts/${p.id}/like`, { method: 'POST', body: { on } }); p.liked = r.liked; p.likes = r.likes; setN(like, r.likes); like.setAttribute('aria-label', `Glow (${r.likes})`); refreshStamp(); skyRefresh?.(); }
    catch (x) { p.liked = !on; p.likes += on ? -1 : 1; like.classList.toggle('on', p.liked); like.setAttribute('aria-pressed', String(p.liked)); setN(like, p.likes); fail(x); }
    likeBusy = false;
  });
  mark.addEventListener('click', async (e) => {
    stop(e);
    if (!requireLogin('keep posts')) return;
    try {
      const r = await api(`/api/posts/${p.id}/bookmark`, { method: 'POST', body: { on: !p.bookmarked } });
      p.bookmarked = r.bookmarked;
      mark.classList.toggle('on', r.bookmarked); mark.setAttribute('aria-pressed', String(r.bookmarked));
      mark.setAttribute('aria-label', r.bookmarked ? 'Remove from Kept' : 'Keep post');
      toast(r.bookmarked ? 'Kept for later' : 'Removed from Kept');
    } catch (x) { fail(x); }
  });
  share.addEventListener('click', (e) => { stop(e); copyLink(`/#/p/${p.id}`); });
  const row = h('div', { class: 'actions', role: 'group', 'aria-label': 'Post actions' }, reply, repost, like, mark, share);
  return row;
}

function quoteCard(o, clickable = true) {
  if (!o) return h('div', { class: 'quote muted' }, 'This post is no longer available.');
  const el = h(clickable ? 'a' : 'div', { class: 'quote', href: clickable ? '#/p/' + o.id : null, onclick: stop },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, avatar(o.author, 22), postHead(o, { plain: true })),
    o.body ? h('div', { class: 'post-body' }, rich(o.body, false)) : null,
    o.image ? h('div', { class: 'media' }, h('img', { src: o.image, alt: o.image_alt || '', loading: 'lazy' })) : null);
  return el;
}

function postCard(p, opts = {}) {
  if (p.is_repost) {
    if (!p.original) return null;
    const c = postCard(p.original, opts);
    c.querySelector('.post-main')?.prepend(h('div', { class: 'ctx' }, icon('pass'),
      h('a', { href: '#/u/' + p.author.username, onclick: stop }, p.mine ? 'You passed this on' : `${p.author.display_name} passed this on`)));
    return c;
  }
  const a = p.author;
  const card = h('article', { class: 'post' + (opts.focus ? ' focus' : '') + (opts.threadParent ? ' thread-parent' : '') + (p.anon ? ' masked' : ''),
    'aria-label': `${p.anon ? 'Masked post' : 'Post by ' + a.display_name}${p.mood ? ', feeling ' + MOODS[p.mood]?.label : ''}, ${ago(p.created_at)}`, tabindex: opts.focus ? null : '0', 'data-id': p.id });
  if (p.mood && MOODS[p.mood]) { card.style.setProperty('--mood', MOODS[p.mood].color); card.classList.add('has-mood'); }
  const avatarEl = a.anon ? avatar(a, 44) : h('a', { href: '#/u/' + a.username, onclick: stop, tabindex: '-1', 'aria-hidden': 'true' }, avatar(a, 44));
  const body = p.body ? h('div', { class: 'post-body' }, rich(p.body)) : null;
  const media = p.image ? h('div', { class: 'media' }, h('img', { src: p.image, alt: p.image_alt || 'Photo (no description)', loading: 'lazy', decoding: 'async' })) : null;
  const replying = p.reply_to && !opts.hideReplying ? h('div', { class: 'replying' }, 'Replying to ',
    p.reply_to_user ? h('a', { href: '#/u/' + p.reply_to_user, onclick: stop }, '@' + p.reply_to_user) : h('a', { href: '#/p/' + p.reply_to, onclick: stop }, p.reply_to_user === '' ? 'a masked post' : 'a post')) : null;
  const quote = 'original' in p ? quoteCard(p.original) : null;
  const menuFor = postMenu(p, card);
  if (opts.focus) {
    const more = menuButton('More options', { class: 'icon-btn', style: { color: 'var(--muted)' } });
    more.append(icon('more'));
    more.addEventListener('click', (e) => { e.stopPropagation(); menuFor(more); });
    card.append(
      h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' } }, avatarEl,
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { class: 'nm' }, a.anon ? h('span', null, 'Anonymous') : h('a', { href: '#/u/' + a.username }, a.display_name), adminBadge(a)),
          h('div', { class: 'hd' }, a.anon ? h('span', { class: 'anon-pill' }, icon('mask', 12), 'Posted in Mask mode') : '@' + a.username)),
        p.mood ? moodChip(p.mood) : null,
        more),
      replying, body, p.poll ? pollWidget(p) : null, media, quote,
      h('div', { class: 'stamp' }, h('time', { datetime: new Date(p.created_at).toISOString() }, fullTime(p.created_at)),
        p.edited_at ? h('span', null, ' · Edited ' + ago(p.edited_at)) : null,
        h('span', { class: 'stamp-counts' }, stampText(p))),
      actionsRow(p));
    return card;
  }
  card.append(
    h('div', { class: 'left' }, avatarEl),
    h('div', { class: 'post-main' },
      opts.pinned ? h('div', { class: 'pinned-label' }, icon('pin'), 'Pinned') : null,
      postHead(p, { menuFor }), replying, body, p.poll ? pollWidget(p) : null, media, quote, actionsRow(p)));
  card.addEventListener('click', (e) => {
    if (e.target.closest('a,button') || getSelection().toString()) return;
    location.hash = '#/p/' + p.id;
  });
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === card) location.hash = '#/p/' + p.id; });
  return card;
}

// Paginated list with infinite scroll. loader(cursor) -> { items, next }
function feedList(loader, emptyEl, { renderItem = (p) => postCard(p) } = {}) {
  const list = h('div', { class: 'feed', 'aria-busy': 'true' });
  const tail = h('div', { class: 'loader' }, h('div', { class: 'spinner', role: 'progressbar', 'aria-label': 'Loading' }));
  const sentinel = h('div', { class: 'sentinel' });
  const wrap = h('div', { class: 'feed' }, list, tail, sentinel);
  const seen = new Set();
  let next = 0, loading = false, done = false, topId = 0;
  const load = async () => {
    if (loading || done) return;
    loading = true;
    try {
      const res = await loader(next);
      for (const p of res.items) {
        const key = p.is_repost ? 'r' + p.id : String(p.id);
        if (seen.has(key)) continue;
        seen.add(key);
        topId = Math.max(topId, p.id || 0);
        const c = renderItem(p); if (c) list.append(c);
      }
      next = res.next; done = !res.next;
      if (done) { clear(tail); if (!list.children.length) tail.append(typeof emptyEl === 'function' ? emptyEl() : emptyEl); }
    } catch (x) {
      clear(tail).append(h('div', { class: 'empty' }, h('h2', null, 'Couldn’t load this'), h('p', null, x.message),
        h('button', { class: 'btn btn-brand', type: 'button', onclick: () => { done = false; clear(tail).append(h('div', { class: 'spinner' })); load(); } }, 'Try again')));
      done = true;
    }
    list.setAttribute('aria-busy', 'false');
    loading = false;
  };
  let attached = false;
  const io = new IntersectionObserver((ents) => {
    if (sentinel.isConnected) attached = true; else if (attached) { io.disconnect(); return; }
    if (ents.some((e) => e.isIntersecting)) load();
  }, { rootMargin: '900px' });
  io.observe(sentinel);
  onLeave(() => io.disconnect());
  load();
  return {
    el: wrap,
    addPost(p) { tail.querySelector('.empty')?.remove(); const c = renderItem(p); if (c) { list.prepend(c); seen.add(String(p.id)); topId = Math.max(topId, p.id); } },
    topId: () => topId,
  };
}
const stampText = (p) => [p.likes ? ` · ${fmt(p.likes)} ${p.likes === 1 ? 'glow' : 'glows'}` : '', p.reposts ? ` · ${fmt(p.reposts)} ${p.reposts === 1 ? 'pass' : 'passes'}` : ''].join('');
const emptyState = (title, text, action, ic = 'sparkle') => h('div', { class: 'empty' }, h('div', { class: 'empty-ic', 'aria-hidden': 'true' }, icon(ic)), h('h2', null, title), h('p', null, text), action || null);

// ---------- views ----------
function onlineStrip() {
  const online = state.trends?.online || [];
  if (!online.length) return null;
  return h('section', { class: 'card online-strip', 'aria-label': 'Online now' },
    h('div', { class: 'strip' + (online.length < 4 ? ' few' : '') }, online.map((u) => h('a', { href: '#/u/' + u.username, title: u.display_name }, avatar(u, online.length < 4 ? 40 : 54), h('span', null, u.display_name.split(' ')[0])))));
}
// Night City: the last 24 hours of posts as a neon skyline.
// Every post lights a window (colour = mood). Warmer posts (glows, passes, replies) sit on higher floors,
// older posts on the left, newer on the right. The three warmest posts become neon signs on the rooftops.
// Performance: no per-element blur/drop-shadow filters (glows are pre-built gradients), only a handful of
// opacity/transform animations, and everything pauses while the city is off-screen or the tab is hidden.
let skyRefresh = null;
function nightCity() {
  const wrap = h('section', { class: 'sky city', 'aria-labelledby': 'sky-title' });
  const svgNS = 'http://www.w3.org/2000/svg';
  const narrow = matchMedia('(max-width: 759px)').matches;
  const W = narrow ? 400 : 600, H = narrow ? 340 : 270;
  const el = (tag, attrs) => { const n = document.createElementNS(svgNS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const status = h('p', { class: 'sky-status', 'aria-live': 'polite' }, 'Switching on the city lights…');
  const head = h('div', { class: 'sky-head' }, h('h2', { id: 'sky-title' }, 'Night City'), status);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sky-svg', role: 'group', 'aria-label': 'Lit windows, one per post. Use the arrow keys to move between them and Enter to open one.' });

  // ---- shared gradients (one set per mood colour; reused by every window) ----
  const palette = { none: '#ffd27a', ...Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, m.color])) };
  const defs = el('defs', {});
  let g = `
    <linearGradient id="nc-bldg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1e4a"/><stop offset="1" stop-color="#120b22"/></linearGradient>
    <linearGradient id="nc-bldg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241840"/><stop offset="1" stop-color="#0f0a1d"/></linearGradient>
    <linearGradient id="nc-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d2866" stop-opacity=".7"/><stop offset="1" stop-color="#1a1030" stop-opacity=".25"/></linearGradient>
    <linearGradient id="nc-street" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0f2e"/><stop offset="1" stop-color="#0b0716"/></linearGradient>
    <linearGradient id="nc-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d8d" stop-opacity="0"/><stop offset="1" stop-color="#ff4d8d" stop-opacity=".22"/></linearGradient>
    <linearGradient id="nc-aurora" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6c4dff" stop-opacity="0"/><stop offset=".45" stop-color="#6c4dff" stop-opacity=".28"/><stop offset=".7" stop-color="#ff4d8d" stop-opacity=".18"/><stop offset="1" stop-color="#ff4d8d" stop-opacity="0"/></linearGradient>
    <radialGradient id="nc-moon"><stop offset="0" stop-color="#fff3dc" stop-opacity=".55"/><stop offset=".35" stop-color="#ffd9a8" stop-opacity=".18"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="nc-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  for (const [k, c] of Object.entries(palette)) {
    g += `<radialGradient id="nc-wg-${k}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset=".4" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    g += `<linearGradient id="nc-rf-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
  }
  defs.innerHTML = g;
  svg.append(defs);

  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const streetY = H - 34;
  // ---- sky: aurora band, stars (two twinkle groups), moon with halo, drone ----
  svg.append(el('path', { d: `M0 ${H * 0.28} C ${W * 0.3} ${H * 0.12}, ${W * 0.6} ${H * 0.36}, ${W} ${H * 0.16} L ${W} ${H * 0.3} C ${W * 0.6} ${H * 0.48}, ${W * 0.3} ${H * 0.26}, 0 ${H * 0.4} Z`, fill: 'url(#nc-aurora)', 'aria-hidden': 'true' }));
  const starsA = el('g', { class: 'stars a', 'aria-hidden': 'true' }), starsB = el('g', { class: 'stars b', 'aria-hidden': 'true' });
  for (let i = 0; i < 46; i++) (i % 2 ? starsA : starsB).append(el('circle', { cx: (rnd() * W).toFixed(1), cy: (rnd() * H * 0.42).toFixed(1), r: (rnd() * 0.9 + 0.3).toFixed(2), fill: '#fff' }));
  svg.append(starsA, starsB);
  const mx = W - 74, my = 44;
  svg.append(el('circle', { cx: mx, cy: my, r: 46, fill: 'url(#nc-moon)', 'aria-hidden': 'true' }), el('circle', { cx: mx, cy: my, r: 14, fill: '#ffeccc', 'aria-hidden': 'true' }), el('circle', { cx: mx - 4, cy: my - 3, r: 3, fill: '#f3d9b0', opacity: '.6', 'aria-hidden': 'true' }));
  const drone = el('g', { class: 'drone', 'aria-hidden': 'true' });
  drone.append(el('rect', { x: -6, y: -1, width: 12, height: 2, rx: 1, fill: '#3a2b5c' }), el('circle', { cx: -6, cy: 0, r: 1.6, class: 'blink r' }), el('circle', { cx: 6, cy: 0, r: 1.6, class: 'blink g' }));
  const droneLane = el('g', { transform: `translate(0 ${(H * 0.2).toFixed(0)})`, 'aria-hidden': 'true' }); droneLane.append(drone);
  svg.append(droneLane);

  // ---- far skyline with tiny dim windows for depth ----
  const far = el('g', { 'aria-hidden': 'true' });
  for (let x = -10; x < W; ) {
    const w = 22 + rnd() * 34, top = streetY - 70 - rnd() * 95;
    far.append(el('rect', { x: x.toFixed(1), y: top.toFixed(1), width: w.toFixed(1), height: (streetY - top).toFixed(1), fill: 'url(#nc-far)' }));
    for (let k = 0; k < 4; k++) if (rnd() > 0.35) far.append(el('rect', { x: (x + 3 + rnd() * (w - 6)).toFixed(1), y: (top + 6 + rnd() * (streetY - top - 20)).toFixed(1), width: 1.6, height: 1.6, fill: '#ffcf8a', opacity: (0.25 + rnd() * 0.35).toFixed(2) }));
    x += w + 2;
  }
  svg.append(far);

  // ---- main buildings ----
  const B = narrow ? 5 : 8, COLS = 2, CELL = narrow ? 26 : 22, PAD = narrow ? 6 : 5, ROWS = 7;
  const gap = (W - 24 - B * (COLS * CELL + 2 * PAD)) / (B - 1);
  const buildings = [];
  const city = el('g', { 'aria-hidden': 'true' });
  for (let b = 0; b < B; b++) {
    const maxFloors = Math.floor((streetY - 108 - PAD * 2 - 8) / CELL);
    const floors = Math.max(3, Math.min(maxFloors, ROWS - 2 + Math.floor(rnd() * 3)) - (b % 3 === 1 ? 1 : 0));
    const bw = COLS * CELL + 2 * PAD, bx = 12 + b * (bw + gap), bh = floors * CELL + PAD * 2 + 8, by = streetY - bh;
    city.append(el('rect', { x: bx, y: by, width: bw, height: bh, fill: b % 2 ? 'url(#nc-bldg)' : 'url(#nc-bldg2)' }),
      el('rect', { x: bx, y: by, width: 2, height: bh, fill: '#8c6cff', opacity: '.22' }), // rim light
      el('rect', { x: bx - 1, y: by - 2, width: bw + 2, height: 3, fill: '#3a2a5e' })); // roof cap
    const roof = rnd();
    if (roof < 0.33) { // water tower
      const tx = bx + bw * 0.62;
      city.append(el('rect', { x: tx - 6, y: by - 16, width: 12, height: 9, rx: 2, fill: '#2f2250' }), el('path', { d: `M${tx - 6} ${by - 16} L${tx} ${by - 21} L${tx + 6} ${by - 16} Z`, fill: '#3a2a5e' }),
        el('line', { x1: tx - 4, y1: by - 7, x2: tx - 5, y2: by - 2, stroke: '#3a2a5e', 'stroke-width': 1 }), el('line', { x1: tx + 4, y1: by - 7, x2: tx + 5, y2: by - 2, stroke: '#3a2a5e', 'stroke-width': 1 }));
    } else if (roof < 0.66) { // antenna with beacon
      const ax = bx + bw * 0.3;
      city.append(el('line', { x1: ax, y1: by - 2, x2: ax, y2: by - 22, stroke: '#4a3a70', 'stroke-width': 1.2 }), el('circle', { cx: ax, cy: by - 22, r: 1.6, class: 'beacon' }));
    } else { // AC units
      city.append(el('rect', { x: bx + 6, y: by - 6, width: 10, height: 5, fill: '#2f2250' }), el('rect', { x: bx + bw - 18, y: by - 5, width: 8, height: 4, fill: '#2f2250' }));
    }
    for (let r = 0; r < floors; r++) for (let c = 0; c < COLS; c++)
      city.append(el('rect', { x: bx + PAD + c * CELL + 4, y: by + PAD + 8 + r * CELL + 4, width: CELL - 8, height: CELL - 8, rx: 1.5, fill: '#fff', opacity: '.05' }));
    buildings.push({ bx, by, bw, floors });
  }
  svg.append(city);
  // ---- wet street with neon curb and haze ----
  svg.append(el('rect', { x: 0, y: streetY, width: W, height: H - streetY, fill: 'url(#nc-street)', 'aria-hidden': 'true' }));
  const reflections = el('g', { 'aria-hidden': 'true' });
  svg.append(reflections);
  svg.append(el('rect', { x: 0, y: streetY - 40, width: W, height: 40, fill: 'url(#nc-haze)', 'aria-hidden': 'true' }),
    el('line', { x1: 0, y1: streetY + 0.5, x2: W, y2: streetY + 0.5, stroke: '#ff4d8d', 'stroke-width': 4, opacity: '.18', 'aria-hidden': 'true' }),
    el('line', { x1: 0, y1: streetY + 0.5, x2: W, y2: streetY + 0.5, stroke: '#ff7aa8', 'stroke-width': 1.1, 'aria-hidden': 'true' }));
  const axis = el('g', { class: 'sky-axis', 'aria-hidden': 'true' });
  for (const [x, label, anchor] of [[14, 'earlier', 'start'], [W - 14, 'now', 'end']]) { const t = el('text', { x, y: H - 8, 'text-anchor': anchor, 'font-size': narrow ? 14 : 11 }); t.textContent = label; axis.append(t); }
  svg.append(axis);
  const lights = el('g', {});
  const signs = el('g', {});
  svg.append(lights, signs);
  const bar = h('div', { class: 'moodbar' });
  wrap.append(head, svg, bar);

  let winEls = [];
  const focusAt = (idx) => { const n = winEls.length; if (!n) return; const next = winEls[(idx + n) % n]; winEls.forEach((a) => a.setAttribute('tabindex', '-1')); next.setAttribute('tabindex', '0'); next.focus(); };
  svg.addEventListener('keydown', (e) => {
    const idx = winEls.indexOf(document.activeElement);
    if (idx < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); focusAt(idx + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); focusAt(idx - 1); }
    if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
    if (e.key === 'End') { e.preventDefault(); focusAt(winEls.length - 1); }
  });
  const setMood = (m) => { const q = [state.route.tab === 'following' ? 'tab=following' : '', m ? 'mood=' + m : ''].filter(Boolean).join('&'); location.hash = q ? '#/?' + q : '#/'; };
  const label = (l) => `${MOODS[l.mood] ? MOODS[l.mood].label + ' window' : 'Window'}: ${l.who}, ${agoPhrase(l.created_at)}${l.glow ? ', warmth ' + l.glow : ''}: ${l.snippet}`;

  const draw = ({ lanterns: posts, moods, total }) => {
    clear(lights); clear(signs); clear(reflections); clear(bar); winEls = [];
    if (!posts.length) {
      const t = el('text', { x: W / 2, y: 92, 'text-anchor': 'middle', class: 'sky-empty' }); t.textContent = 'The city is dark. Light the first window.';
      lights.append(t);
    }
    const capacity = buildings.reduce((n, b) => n + b.floors * COLS, 0);
    const shown = [...posts].sort((a, b) => a.created_at - b.created_at).slice(-capacity);
    status.textContent = !total ? 'No windows lit in the last 24 hours yet.'
      : state.mood ? `${moods[state.mood] || 0} of ${plural(total, 'window')} glow ${MOODS[state.mood].label.toLowerCase()} in the last 24 hours.`
      : `${plural(total, 'window')} lit in the last 24 hours${total > shown.length ? `, showing the newest ${shown.length}` : ''}.`;
    const maxGlow = Math.max(4, ...shown.map((l) => l.glow));
    const taken = new Set();
    const n = shown.length;
    const place = (l, i) => {
      const b0 = n === 1 ? Math.floor(B / 2) : Math.round((i / (n - 1)) * (B - 1));
      const warmth = Math.sqrt(l.glow / maxGlow);
      for (let d = 0; d < B; d++) for (const b of [b0 - d, b0 + d]) {
        if (b < 0 || b >= B) continue;
        const bd = buildings[b];
        const want = Math.round((1 - warmth) * (bd.floors - 1));
        for (let k = 0; k < bd.floors; k++) for (const r of [want - k, want + k]) {
          if (r < 0 || r >= bd.floors) continue;
          for (const c of (i % 2 ? [1, 0] : [0, 1])) { const key = `${b}:${r}:${c}`; if (!taken.has(key)) { taken.add(key); return { b, r, c }; } }
        }
      }
      return null;
    };
    shown.forEach((l, i) => {
      const spot = place(l, i);
      if (!spot) return;
      const bd = buildings[spot.b];
      const x = bd.bx + PAD + spot.c * CELL, y = bd.by + PAD + 8 + spot.r * CELL;
      const key = MOODS[l.mood] ? l.mood : 'none';
      const dim = state.mood && l.mood !== state.mood;
      const flick = (l.id % 5 === 0) ? ' flick' : ''; // only a few windows flicker (cheap, and more natural)
      const a = el('a', { href: '#/p/' + l.id, class: 'win' + (dim ? ' dim' : '') + flick, tabindex: i === n - 1 ? '0' : '-1', 'aria-label': label(l), style: `animation-delay:-${((l.id * 37) % 70) / 10}s` });
      const title = el('title', {}); title.textContent = `${l.who}: ${l.snippet}`;
      a.append(title,
        el('rect', { x: x - 2, y: y - 2, width: CELL + 4, height: CELL + 4, class: 'hit' }),
        el('circle', { cx: x + CELL / 2, cy: y + CELL / 2, r: CELL * 0.95, fill: `url(#nc-wg-${key})`, class: 'halo' }),
        el('rect', { x: x + 4, y: y + 4, width: CELL - 8, height: CELL - 8, rx: 1.5, fill: palette[key], class: 'pane' }),
        el('rect', { x: x + 4, y: y + 4, width: CELL - 8, height: (CELL - 8) / 2, rx: 1.5, fill: 'url(#nc-glass)' }),
        el('rect', { x: x + 4, y: y + 4 + (CELL - 8) / 2 - 0.5, width: CELL - 8, height: 1, fill: '#000', opacity: '.25' }));
      lights.append(a);
      winEls.push(a);
      // reflection streak on the wet street below the window
      if (!dim) reflections.append(el('rect', { x: x + 5, y: streetY + 2, width: CELL - 10, height: Math.min(26, 10 + (bd.floors - spot.r) * 2.5), fill: `url(#nc-rf-${key})`, opacity: '.7' }));
    });
    // neon signs for the three warmest posts (one per building); double-tube look without filters
    const used = new Set();
    [...shown].filter((l) => l.glow > 0).sort((a, b) => b.glow - a.glow).slice(0, 3).forEach((l) => {
      const i = shown.indexOf(l);
      const b = n === 1 ? Math.floor(B / 2) : Math.round((i / (n - 1)) * (B - 1));
      if (used.has(b)) return;
      used.add(b);
      const bd = buildings[b];
      const key = MOODS[l.mood] ? l.mood : 'none';
      const c = l.mood ? palette[key] : '#ff4d8d';
      const word = (MOODS[l.mood]?.label || 'Hot').toUpperCase();
      const fs = narrow ? 11 : 9.5;
      const sw = Math.max(bd.bw + 4, word.length * fs * 0.7 + 16), sx = bd.bx + bd.bw / 2 - sw / 2, sy = bd.by - 30;
      const dim = state.mood && l.mood !== state.mood;
      const a = el('a', { href: '#/p/' + l.id, class: 'neon' + (dim ? ' dim' : ''), 'aria-label': `Neon sign, hottest post: ${label(l)}` });
      const cx = bd.bx + bd.bw / 2, ty = sy + 13;
      const glowText = el('text', { x: cx, y: ty, 'text-anchor': 'middle', 'font-size': fs, class: 'neon-text-glow', stroke: c }); glowText.textContent = word;
      const text = el('text', { x: cx, y: ty, 'text-anchor': 'middle', 'font-size': fs, class: 'neon-text', fill: '#fff' }); text.textContent = word;
      a.append(el('circle', { cx, cy: sy + 9, r: sw * 0.75, fill: `url(#nc-wg-${key})`, opacity: '.6', class: 'neon-aura' }),
        el('line', { x1: bd.bx + 8, y1: sy + 18, x2: bd.bx + 8, y2: bd.by - 2, stroke: '#4a3a70', 'stroke-width': 1 }), el('line', { x1: bd.bx + bd.bw - 8, y1: sy + 18, x2: bd.bx + bd.bw - 8, y2: bd.by - 2, stroke: '#4a3a70', 'stroke-width': 1 }),
        el('rect', { x: sx, y: sy, width: sw, height: 18, rx: 7, fill: 'rgba(10,6,22,.72)', stroke: c, 'stroke-width': 5, 'stroke-opacity': '.25' }),
        el('rect', { x: sx, y: sy, width: sw, height: 18, rx: 7, fill: 'none', stroke: c, 'stroke-width': 1.5, class: 'neon-frame' }),
        glowText, text);
      signs.append(a);
    });
    const counted = Object.values(moods).reduce((x, y) => x + y, 0);
    const strip = h('div', { class: 'moodstrip', 'aria-hidden': 'true' });
    for (const [k, c] of Object.entries(moods)) if (c) strip.append(h('span', { style: { flex: c, background: MOODS[k].color } }));
    const top = Object.entries(moods).sort((a, b) => b[1] - a[1])[0];
    const chips = h('div', { class: 'moodchips', role: 'group', 'aria-label': 'Show posts by mood' },
      h('button', { type: 'button', class: 'mchip' + (!state.mood ? ' on' : ''), 'aria-pressed': String(!state.mood), 'data-mood': '', onclick: () => setMood('') }, 'All moods'),
      Object.entries(MOODS).map(([k, m]) => h('button', { type: 'button', class: 'mchip' + (state.mood === k ? ' on' : ''), 'aria-pressed': String(state.mood === k), 'data-mood': k, style: { '--mood': m.color }, onclick: () => setMood(state.mood === k ? '' : k) },
        h('i', { 'aria-hidden': 'true' }), m.label, moods[k] ? h('small', null, String(moods[k])) : null)));
    bar.append(h('div', { class: 'moodline' }, h('b', null, counted ? `${partOfDay()} the city feels ${MOODS[top[0]].label.toLowerCase()}` : `No moods yet ${partOfDay().toLowerCase()}`), counted ? strip : null), chips);
  };
  const load = () => api('/api/sky').then(draw).catch(() => { status.textContent = 'The city lights couldn’t load right now.'; });
  load();
  skyRefresh = load;
  // Pause every animation while the city is off-screen (or the tab is hidden) to save battery and keep scrolling smooth.
  const io = new IntersectionObserver(([e]) => wrap.classList.toggle('idle', !e.isIntersecting));
  io.observe(wrap);
  const onVis = () => wrap.classList.toggle('hidden-tab', document.hidden);
  document.addEventListener('visibilitychange', onVis);
  // Rotating a phone or resizing across the phone breakpoint rebuilds the city at the right shape.
  const mq = matchMedia('(max-width: 759px)');
  let t;
  const detach = () => { mq.removeEventListener('change', onBreakpoint); window.removeEventListener('resize', onBreakpoint); document.removeEventListener('visibilitychange', onVis); io.disconnect(); clearTimeout(t); };
  const onBreakpoint = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!wrap.isConnected || mq.matches === narrow) return;
      const focusedId = document.activeElement?.closest?.('.win')?.getAttribute('href');
      detach();
      const fresh = nightCity();
      wrap.replaceWith(fresh);
      if (focusedId) setTimeout(() => { const a = fresh.querySelector(`.win[href="${focusedId}"]`); if (a) { fresh.querySelectorAll('.win').forEach((x) => x.setAttribute('tabindex', '-1')); a.setAttribute('tabindex', '0'); a.focus(); } }, 700);
    }, 150);
  };
  mq.addEventListener('change', onBreakpoint);
  window.addEventListener('resize', onBreakpoint);
  onLeave(() => { detach(); if (skyRefresh === load) skyRefresh = null; });
  return wrap;
}

function viewHome(main) {
  let tab = state.me && state.route.tab === 'following' ? 'following' : 'foryou';
  const moodQ = state.mood ? 'mood=' + state.mood : '';
  const head = colhead({ tabs: [['Buzzing', moodQ ? '#/?' + moodQ : '#/', tab === 'foryou'], ...(state.me ? [['Following', '#/?tab=following' + (moodQ ? '&' + moodQ : ''), tab === 'following']] : [])] });
  main.append(head);
  main.append(nightCity());
  if (state.refocusMood !== undefined) { const m = state.refocusMood; state.refocusMood = undefined; setTimeout(() => document.querySelector(`.mchip[data-mood="${m}"]`)?.focus(), 400); }
  const strip = onlineStrip(); if (strip) main.append(strip);
  const pill = h('div', { class: 'newpill', 'aria-live': 'polite' });
  main.append(pill);
  if (state.me) main.append(composer({ onPosted: (p) => { homeFeed?.addPost(p); afterPost(p); toast(p.anon ? 'Posted in Mask mode' : 'Posted'); } }));
  const feedBox = h('div', { class: 'feed tab-body' });
  const makeFeed = () => feedList((c) => api(`/api/feed?tab=${tab}&cursor=${c}${state.mood ? '&mood=' + state.mood : ''}`),
    () => tab === 'following'
      ? (state.mood ? emptyState(`No ${MOODS[state.mood].label.toLowerCase()} posts yet`, 'Try another mood, or post one yourself.', null, 'moodic') : emptyState('Your circle is quiet', 'Follow a few people and their posts will show up here.', h('a', { class: 'btn btn-brand btn-lg', href: '#/explore?tab=people' }, 'Find people')))
      : state.mood ? emptyState(`No ${MOODS[state.mood].label.toLowerCase()} posts yet`, 'Try another mood, or post one yourself.', null, 'moodic') : emptyState(`Welcome to ${SITE}`, state.me ? 'Nobody has posted yet. Start things off above.' : 'Nobody has posted yet. Join and be the first.', state.me ? null : h('a', { class: 'btn btn-brand btn-lg', href: '#/signup' }, 'Create account')));
  homeFeed = makeFeed();
  feedBox.append(homeFeed.el);
  main.append(feedBox);
  state.softNav = (r) => {
    if (r.name !== 'home') return false;
    const nextTab = state.me && r.tab === 'following' ? 'following' : 'foryou';
    const moodChanged = r.mood !== state.mood;
    tab = nextTab; state.mood = r.mood;
    const q = state.mood ? 'mood=' + state.mood : '';
    const links = head.querySelectorAll('.tabs a');
    if (links[0]) links[0].setAttribute('href', q ? '#/?' + q : '#/');
    if (links[1]) links[1].setAttribute('href', '#/?tab=following' + (q ? '&' + q : ''));
    markTabs(head, (a, i) => (i === 0 ? tab === 'foryou' : tab === 'following'));
    homeFeed = makeFeed();
    holdHeight(feedBox);
    clear(feedBox).append(homeFeed.el);
    clear(pill);
    if (moodChanged) skyRefresh?.().then(() => document.querySelector(`.mchip[data-mood="${state.mood}"]`)?.focus());
    return true;
  };
  const checkNew = async () => {
    if (document.hidden || !homeFeed) return;
    try {
      const { count } = await api(`/api/feed/latest?tab=${tab}&since=${homeFeed.topId()}`);
      clear(pill);
      if (count > 0) pill.append(h('button', { type: 'button', class: 'btn btn-brand', onclick: () => { scrollTo({ top: 0, behavior: 'smooth' }); render(); } }, icon('arrowup'), `${plural(count, 'new post')}`));
    } catch { /* offline */ }
  };
  const poll = setInterval(checkNew, 60000);
  const onPost = () => setTimeout(checkNew, 300);
  window.addEventListener('asiaras:post', onPost);
  onLeave(() => { clearInterval(poll); window.removeEventListener('asiaras:post', onPost); homeFeed = null; });
}

async function viewExplore(main, params) {
  const q = params.get('q') || '';
  state.softNav = (r) => (r.name === 'explore' && (r.params.get('q') || '') === q ? (softSwap((t) => viewExplore(t, r.params)), true) : false);
  const tab = params.get('tab') || (q ? 'top' : 'trending');
  const inp = h('input', { type: 'search', value: q, placeholder: `Search people, posts, #tags`, 'aria-label': `Search ${SITE}`, enterkeyhint: 'search' });
  const form = h('form', { class: 'searchbox', role: 'search', style: { flex: 1 } }, h('label', null, icon('search'), inp));
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = inp.value.trim(); location.hash = v ? '#/explore?q=' + encodeURIComponent(v) : '#/explore'; });
  const qs = (t) => `#/explore?${q ? 'q=' + encodeURIComponent(q) + '&' : ''}tab=${t}`;
  const tabs = q ? [['Posts', qs('top'), tab === 'top'], ['People', qs('people'), tab === 'people']] : [['Rising', qs('trending'), tab === 'trending'], ['People', qs('people'), tab === 'people']];
  main.append(colhead({ back: !!q, right: form, tabs }));
  if (!q && !matchMedia('(pointer: coarse)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 0);
  if (tab === 'people') {
    const { items } = await api(q ? `/api/users?q=${encodeURIComponent(q)}&limit=40` : '/api/users?suggest=1&limit=40');
    main.append(items.length ? h('div', { class: 'people-list' }, items.map((u) => personRow(u, { button: !!state.me, bio: true })))
      : emptyState(q ? `No one matches “${q}”` : 'You know everyone already', q ? 'Try a different name or @handle.' : 'You follow everyone here. Nice.'));
    return;
  }
  if (q) {
    main.append(feedList((c) => api(`/api/search?q=${encodeURIComponent(q)}&cursor=${c}`), emptyState(`Nothing for “${q}”`, 'Try different words, or check the spelling.')).el);
    return;
  }
  const t = state.trends || (await api('/api/trends'));
  if (t.trending.length) main.append(h('section', { class: 'card' }, h('h2', null, icon('flame'), 'Rising this week'),
    t.trending.map((x, i) => h('a', { class: 'trend', href: '#/explore?q=' + encodeURIComponent('#' + x.tag) },
      h('div', { class: 'k' }, `Rising · No. ${i + 1}`), h('div', { class: 't' }, '#' + x.tag), h('div', { class: 'k' }, plural(x.count, 'post'))))));
  main.append(h('h2', { style: { margin: '8px 4px 0', fontSize: '20px' } }, 'Buzzing right now'));
  main.append(feedList((c) => api(`/api/feed?tab=foryou&cursor=${c}`), emptyState('Nothing here yet', 'Posts will show up as people start talking.')).el);
}

async function viewNotifications(main, tab) {
  if (!state.me) return viewAuth(main, 'login');
  state.softNav = (r) => (r.name === 'notifications' ? (softSwap((t) => viewNotifications(t, r.tab)), true) : false);
  main.append(colhead({ title: 'Alerts', tabs: [['Everything', '#/notifications', tab !== 'mentions'], ['Mentions & replies', '#/notifications/mentions', tab === 'mentions']] }));
  const verb = { question: 'sent you a masked question', answer: 'answered your question', like: 'lit up your post', repost: 'passed your post on', quote: 'quoted your post', reply: 'replied to you', mention: 'mentioned you', follow: 'followed you' };
  const ic = { question: 'mask', answer: 'mask', like: 'lantern', repost: 'pass', quote: 'pen', reply: 'reply', mention: 'at', follow: 'userplus' };
  const list = h('div', { class: 'alerts' });
  const more = h('div', { class: 'loader' });
  let cursor = 0, any = false;
  // Group likes/reposts/follows on the same post that arrive together: "Ana and 2 others liked your post".
  const group = (items) => {
    const out = [];
    for (const n of items) {
      const prev = out[out.length - 1];
      if (prev && ['like', 'repost', 'follow'].includes(n.type) && prev.type === n.type && prev.post_id === n.post_id && !n.actor.anon) { prev.actors.push(n.actor); prev.read = prev.read && n.read; continue; }
      out.push({ ...n, actors: [n.actor] });
    }
    return out;
  };
  const load = async () => {
    const res = await api('/api/notifications?' + (tab === 'mentions' ? 'tab=mentions&' : '') + 'cursor=' + cursor);
    for (const n of group(res.items)) {
      any = true;
      const href = n.type === 'question' ? '#/questions' : n.type === 'answer' ? `#/u/${n.actor.username}/qa` : n.type === 'follow' || !n.post_id ? (n.actor.anon ? '#/notifications' : '#/u/' + n.actor.username) : '#/p/' + n.post_id;
      const first = n.actor.anon ? 'A masked member' : n.actor.display_name;
      const others = n.actors.length - 1;
      list.append(h('a', { class: 'alert' + (n.read ? '' : ' unread'), href },
        h('span', { class: 'kind ' + n.type }, icon(ic[n.type] || 'bell')),
        h('span', { class: 'faces' }, n.actors.slice(0, 3).map((a) => avatar(a, 30))),
        h('span', { class: 'txt' },
          h('span', { class: 'line' }, h('b', null, first), others ? ` and ${plural(others, 'other')}` : '', ' ', verb[n.type] || n.type, h('span', { class: 'muted' }, ' · ' + ago(n.created_at)), n.read ? null : h('span', { class: 'sr-only' }, ' (new)')),
          n.post_body ? h('span', { class: 'snip' }, n.post_body) : null)));
    }
    cursor = res.next;
    clear(more);
    if (cursor) more.append(h('button', { type: 'button', class: 'btn btn-outline', onclick: (e) => { e.target.disabled = true; load().catch(fail); } }, 'Show older'));
  };
  await load();
  if (!any) { main.append(emptyState('All quiet for now', tab === 'mentions' ? 'When someone mentions you or replies, it shows up here.' : 'Likes, reposts, replies and new followers will show up here.', null, 'bell')); return; }
  main.append(h('section', { class: 'card' }, list), more);
  if (state.me.unread) { api('/api/notifications/read', { method: 'POST' }).catch(() => {}); state.me.unread = 0; renderTopbar(); renderTabbar(); }
}

async function viewBookmarks(main) {
  if (!state.me) return viewAuth(main, 'login');
  main.append(colhead({ title: 'Kept', sub: 'Only you can see what you keep', back: true }));
  main.append(feedList((c) => api(`/api/bookmarks?cursor=${c}`), emptyState('Nothing kept yet', 'Tap Keep on any post to hold onto it for later.', null, 'keep')).el);
}

async function viewProfile(main, name, tab) {
  const { user: u, pinned } = await api('/api/users/' + encodeURIComponent(name));
  document.title = `${u.display_name} (@${u.username}) · ${SITE}`;
  main.append(colhead({ title: h('span', { class: 'nm' }, h('span', null, u.display_name), adminBadge(u)), sub: plural(u.posts, 'post'), back: true }));
  const banner = h('div', { class: 'banner' });
  banner.style.backgroundImage = u.banner ? `url("${u.banner}")` : `linear-gradient(135deg, ${u.accent}, color-mix(in srgb, ${u.accent} 25%, #0e0a17))`;
  const actions = h('div', { class: 'pf-actions' });
  if (u.is_me) actions.append(h('button', { type: 'button', class: 'btn btn-outline', onclick: () => openEditProfile() }, icon('pen'), 'Edit profile'));
  else if (!u.blocked && !u.blocks_you) {
    const more = menuButton('More', { class: 'icon-btn outlined' });
    more.append(icon('more'));
    more.addEventListener('click', (e) => { e.stopPropagation(); profileMenu(more, u); });
    actions.append(more);
    if (state.me) actions.append(h('a', { class: 'icon-btn outlined', href: '#/messages/' + u.username, 'aria-label': `Message @${u.username}`, title: 'Message' }, icon('mail')));
    actions.append(followBtn(u, (f) => { u.followers += f ? 1 : -1; const el = $('#followers-n'); if (el) el.textContent = fmt(u.followers); }));
  } else if (u.blocked) {
    actions.append(h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => { try { await api(`/api/users/${u.username}/block`, { method: 'POST', body: { on: false } }); toast(`Unblocked @${u.username}`); render(); } catch (x) { fail(x); } } }, 'Unblock'));
  }
  const extrasMount = h('div', { class: 'pf-extras' });
  const askSlot = h('div');
  main.append(h('section', { class: 'profile-card' }, banner, h('div', { class: 'pf' },
    h('div', { class: 'pf-top' }, avatar(u, 120), actions),
    h('h2', null, u.display_name, adminBadge(u)),
    h('div', { class: 'handle' }, '@' + u.username, u.follows_you ? h('span', { class: 'pill' }, 'Follows you') : null, u.banned ? h('span', { class: 'pill', style: { color: 'var(--danger)' } }, 'Suspended') : null),
    u.bio ? h('p', { class: 'bio' }, rich(u.bio)) : null,
    h('div', { class: 'meta' },
      u.location ? h('span', null, icon('location'), u.location) : null,
      u.website ? h('span', null, icon('link'), h('a', { href: u.website, target: '_blank', rel: 'noopener noreferrer nofollow ugc' }, u.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))) : null,
      h('span', null, icon('calendar'), 'Joined ' + new Date(u.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))),
    h('div', { class: 'counts' },
      h('a', { href: `#/u/${u.username}/followers` }, h('b', { id: 'followers-n' }, fmt(u.followers)), 'followers'),
      h('a', { href: `#/u/${u.username}/following` }, h('b', null, fmt(u.following)), 'following')), extrasMount)));
  profileExtras(u, extrasMount);
  if (!u.is_me && !u.blocked && !u.blocks_you) api(`/api/users/${encodeURIComponent(u.username)}/extras`).then((x) => { if (x.ask_open) askSlot.append(askBox(u)); }).catch(() => {});
  main.append(askSlot);
  if (u.blocks_you) { main.append(emptyState('You can’t see these posts', `@${u.username} has limited who can see their posts.`)); return; }
  if (u.blocked) { main.append(emptyState(`You blocked @${u.username}`, 'Unblock them to see their posts again.')); return; }
  const tabs = [['Posts', 'posts'], ['Replies', 'replies'], ['Photos', 'media'], ['Q&A', 'qa'], ...(u.is_me ? [['Masked', 'masked'], ['Glowed', 'likes']] : [])];
  const ptabs = colhead({ tabs: tabs.map(([l, k]) => [l, `#/u/${u.username}${k === 'posts' ? '' : '/' + k}`, k === tab]) });
  ptabs.classList.add('static');
  const body = h('div', { class: 'feed tab-body' });
  main.append(ptabs, body);
  const emptyFor = (tab) => ({
    posts: u.is_me ? emptyState('Say hi to the world', 'Your posts will show up here. Masked posts stay private to you.', h('button', { type: 'button', class: 'btn btn-brand btn-lg', onclick: () => openCompose() }, 'Write your first post')) : emptyState(`@${u.username} hasn’t posted yet`, 'Check back soon.'),
    replies: emptyState(u.is_me ? 'No replies yet' : `@${u.username} hasn’t replied yet`, 'Replies to other posts show up here.'),
    media: emptyState('No photos yet', 'Posts with photos show up here.'),
    likes: emptyState('Nothing glowed yet', 'Tap Glow on posts you love. Only you can see this list.', null, 'lantern'),
    masked: emptyState('No masked posts', 'Posts you make in Mask mode are listed here. Only you can see this tab.', null, 'mask'),
  }[tab]);
  const showTab = (t) => {
    markTabs(ptabs, (a, i) => tabs[i][1] === t);
    holdHeight(body);
    clear(body);
    if (t === 'qa') {
      if (u.is_me) body.append(h('a', { class: 'notice', href: '#/questions' }, icon('mask', 16), state.me.questions ? ` You have ${plural(state.me.questions, 'unanswered question')}. Answer them →` : ' Your masked-question inbox →'));
      body.append(feedList((c) => api(`/api/users/${encodeURIComponent(u.username)}/questions?cursor=${c}`), emptyState('No answered questions yet', u.is_me ? 'Answer questions from your inbox and they’ll show up here.' : `Ask @${u.username} something above. Their answers show up here.`, null, 'mask'), { renderItem: (q) => qaCard(q) }).el);
      return;
    }
    if (t === 'posts' && pinned) { const c = postCard(pinned, { pinned: true }); if (c) body.append(c); }
    body.append(feedList((c) => api(`/api/users/${encodeURIComponent(u.username)}/posts?tab=${t}&cursor=${c}`), emptyFor(t),
      { renderItem: (p) => (pinned && p.id === pinned.id && t === 'posts' ? null : postCard(p)) }).el);
  };
  showTab(tab);
  state.softNav = (r) => {
    if (r.name !== 'profile' || r.user.toLowerCase() !== u.username.toLowerCase()) return false;
    showTab(r.tab);
    return true;
  };
}
function profileMenu(anchor, u) {
  const me = state.me;
  openMenu(anchor, [
    { icon: 'link', label: 'Copy profile link', onClick: () => copyLink(`/#/u/${u.username}`) },
    me && { icon: 'ban', label: `Block @${u.username}`, danger: true, onClick: async () => {
      if (!(await confirmBox(`Block @${u.username}?`, 'They won’t be able to follow or message you, and you won’t see their posts.', 'Block'))) return;
      try { await api(`/api/users/${u.username}/block`, { method: 'POST', body: { on: true } }); toast(`Blocked @${u.username}`); render(); } catch (x) { fail(x); }
    } },
    me?.is_admin && { icon: 'shield', danger: true, label: u.banned ? `Restore @${u.username}` : `Suspend @${u.username}`, onClick: async () => {
      if (!u.banned && !(await confirmBox(`Suspend @${u.username}?`, 'They’ll be logged out and their named posts hidden until you restore them.', 'Suspend'))) return;
      try { const r = await api(`/api/admin/users/${u.username}/ban`, { method: 'POST', body: { on: !u.banned } }); toast(r.banned ? 'Account suspended' : 'Account restored'); render(); } catch (x) { fail(x); }
    } },
  ]);
}

async function viewFollows(main, name, list) {
  state.softNav = (r) => (r.name === 'follows' && r.user.toLowerCase() === name.toLowerCase() ? (softSwap((t) => viewFollows(t, r.user, r.list)), true) : false);
  const { user: u, items } = await api(`/api/users/${encodeURIComponent(name)}/${list}`);
  main.append(colhead({ title: u.display_name, sub: '@' + u.username, back: true,
    tabs: [['Followers', `#/u/${u.username}/followers`, list === 'followers'], ['Following', `#/u/${u.username}/following`, list === 'following']] }));
  if (!items.length) { main.append(list === 'followers' ? emptyState('No followers yet', 'When people follow this account, they show up here.') : emptyState('Not following anyone yet', 'Accounts they follow show up here.')); return; }
  main.append(h('div', { class: 'people-list' }, items.map((p) => personRow(p, { bio: true }))));
}

async function viewPost(main, id) {
  const { post, ancestors, replies } = await api('/api/posts/' + id);
  document.title = `${post.anon ? 'Masked post' : post.author.display_name}: “${(post.body || 'Photo').slice(0, 50)}” · ${SITE}`;
  main.append(colhead({ title: 'Post', back: true }));
  for (const a of ancestors) { const c = postCard(a, { threadParent: true }); if (c) main.append(c); }
  const focus = postCard(post, { focus: true });
  main.append(focus);
  if (state.me) main.append(composer({ reply_to: post, placeholder: 'Write your reply', submitLabel: 'Reply', onPosted: (r) => { toast(r.anon ? 'Replied in Mask mode' : 'Reply sent'); render(); } }));
  if (replies.length) main.append(h('h2', { style: { margin: '6px 4px 0', fontSize: '18px' } }, plural(replies.length, 'reply').replace('replys', 'replies')));
  const list = h('div', { class: 'feed' });
  for (const r of replies) { const c = postCard(r, { hideReplying: true }); if (c) list.append(c); }
  main.append(replies.length ? list : emptyState('No replies yet', state.me ? 'Start the conversation.' : 'Log in to start the conversation.'));
  if (ancestors.length) setTimeout(() => focus.scrollIntoView({ block: 'center' }), 0);
}

// messages
async function viewMessages(main) {
  if (!state.me) return viewAuth(main, 'login');
  const newBtn = h('button', { type: 'button', class: 'btn btn-brand', onclick: newMessage }, icon('newmsg'), 'New');
  main.append(colhead({ title: 'Inbox', sub: 'Private conversations', right: newBtn }));
  const { items } = await api('/api/dm');
  if (!items.length) {
    main.append(emptyState('Your inbox is empty', 'Start a private conversation. Only you and the other person can read it.',
      h('button', { type: 'button', class: 'btn btn-brand btn-lg', onclick: newMessage }, 'Write a message')));
    return;
  }
  main.append(h('div', { class: 'feed' }, items.map((c) => h('a', { class: 'convo' + (c.unread ? ' unread' : ''), href: '#/messages/' + c.user.username },
    avatar(c.user, 50),
    h('div', { class: 'who' },
      h('div', { class: 'line' }, h('span', { class: 'nm' }, h('span', null, c.user.display_name)), h('span', { class: 'hd' }, '@' + c.user.username), h('span', { class: 'muted', style: { fontSize: '13px' } }, '· ' + ago(c.last.created_at))),
      h('div', { class: 'last' }, (c.last.mine ? 'You: ' : '') + c.last.body)),
    c.unread ? h('span', { class: 'dotu', 'aria-label': `${c.unread} unread` }) : null))));
}
function newMessage() {
  const results = h('div', { style: { paddingBottom: '10px' } });
  const inp = h('input', { type: 'search', placeholder: 'Search people', 'aria-label': 'Search people' });
  let t;
  const search = async () => {
    const v = inp.value.trim();
    const { items } = await api(v ? `/api/users?q=${encodeURIComponent(v)}&limit=12` : '/api/users?suggest=1&limit=8').catch(() => ({ items: [] }));
    const people = items.filter((u) => u.username !== state.me.username);
    clear(results).append(...people.map((u) => {
      const row = personRow(u);
      row.addEventListener('click', (e) => { e.preventDefault(); closeModal(); location.hash = '#/messages/' + u.username; });
      return row;
    }));
    if (!people.length) results.append(h('p', { class: 'muted', style: { padding: '8px 18px' } }, 'No one found.'));
  };
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 200); });
  openModal('New message', h('div', null, h('div', { class: 'searchbox', style: { padding: '0 18px 10px' } }, h('label', null, icon('search'), inp)), results));
  search(); setTimeout(() => inp.focus(), 40);
}
async function viewChat(main, name) {
  if (!state.me) return viewAuth(main, 'login');
  const data = await api('/api/dm/' + encodeURIComponent(name));
  const u = data.user;
  document.title = `${u.display_name} · Inbox · ${SITE}`;
  const list = h('div', { class: 'bubbles', role: 'log', 'aria-live': 'polite', 'aria-label': `Conversation with ${u.display_name}` });
  let lastId = 0;
  const seenIds = new Set();
  const add = (m) => {
    if (seenIds.has(m.id)) return;
    seenIds.add(m.id);
    lastId = Math.max(lastId, m.id);
    list.append(h('div', { class: 'bubble-row' + (m.mine ? ' mine' : '') }, h('div', { class: 'msg' }, rich(m.body)), h('div', { class: 'bubble-time', title: fullTime(m.created_at) }, ago(m.created_at))));
  };
  if (!data.items.length) list.append(h('div', { class: 'empty' }, avatar(u, 72), h('h2', { style: { fontSize: '20px', marginTop: '12px' } }, u.display_name), h('p', null, '@' + u.username + ' · Say hi! Only you two can read this.')));
  data.items.forEach(add);
  const ta = h('textarea', { rows: 1, maxlength: 1000, placeholder: data.can_send ? 'Write a message' : 'You can’t message this account', disabled: !data.can_send, 'aria-label': 'Message' });
  const send = h('button', { type: 'submit', class: 'icon-btn', 'aria-label': 'Send', disabled: true }, icon('send'));
  ta.addEventListener('input', () => { send.disabled = !ta.value.trim(); ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!send.disabled) form.requestSubmit(); } });
  let lastTyping = 0;
  ta.addEventListener('input', () => { if (Date.now() - lastTyping > 3000 && ta.value.trim()) { lastTyping = Date.now(); api(`/api/dm/${encodeURIComponent(u.username)}/typing`, { method: 'POST' }).catch(() => {}); } });
  const typing = h('div', { class: 'typing', 'aria-live': 'polite', hidden: true }, h('span', { class: 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), `${u.display_name} is typing…`);
  const form = h('form', { class: 'chat-form' }, ta, send);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = ta.value; send.disabled = true;
    try {
      const { message } = await api('/api/dm/' + encodeURIComponent(u.username), { method: 'POST', body: { body } });
      list.querySelector('.empty')?.remove();
      add(message); ta.value = ''; ta.style.height = 'auto'; list.scrollTop = list.scrollHeight;
    } catch (x) { fail(x); send.disabled = false; }
    ta.focus();
  });
  main.append(h('div', { class: 'chat' },
    colhead({ back: true, right: h('a', { class: 'chat-head-user', href: '#/u/' + u.username, style: { flex: 1 } }, avatar(u, 36), h('div', { style: { minWidth: 0 } }, h('div', { class: 'nm' }, h('span', null, u.display_name)), h('div', { class: 'hd', style: { fontSize: '13px' } }, '@' + u.username))) }),
    list, typing, form));
  requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
  setTimeout(() => ta.focus(), 0);
  let typingTimer;
  const onDm = (e) => { const d = e.detail; if (d.with.toLowerCase() !== u.username.toLowerCase()) return; const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80; list.querySelector('.empty')?.remove(); add(d.message); typing.hidden = true; if (atBottom || d.message.mine) list.scrollTop = list.scrollHeight; if (!d.message.mine) api(`/api/dm/${encodeURIComponent(u.username)}?after=${d.message.id - 1}`).catch(() => {}); };
  const onTyping = (e) => { if (e.detail.from.toLowerCase() !== u.username.toLowerCase()) return; typing.hidden = false; clearTimeout(typingTimer); typingTimer = setTimeout(() => { typing.hidden = true; }, 4000); };
  window.addEventListener('asiaras:dm', onDm);
  window.addEventListener('asiaras:typing', onTyping);
  onLeave(() => { window.removeEventListener('asiaras:dm', onDm); window.removeEventListener('asiaras:typing', onTyping); clearTimeout(typingTimer); });
  const poll = setInterval(async () => {
    if (document.hidden) return;
    try {
      const r = await api(`/api/dm/${encodeURIComponent(u.username)}?after=${lastId}`);
      if (r.items.length) { const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80; list.querySelector('.empty')?.remove(); r.items.forEach(add); if (atBottom) list.scrollTop = list.scrollHeight; }
    } catch { /* offline */ }
  }, 20000); // fallback; live updates normally arrive instantly
  onLeave(() => clearInterval(poll));
  if (state.me.unread_dm) loadMe().then(() => { renderTopbar(); renderTabbar(); });
}

// admin
async function viewAdmin(main) {
  if (!state.me?.is_admin) { main.append(colhead({ title: 'Admin', back: true }), emptyState('Admins only', 'You don’t have access to this page.', null, 'shield')); return; }
  main.append(colhead({ title: 'Admin', sub: 'Reports, accounts and an action log', back: true }));
  // account lookup
  const inp = h('input', { id: 'lookup-user', placeholder: ' ', autocomplete: 'off', autocapitalize: 'off' });
  const result = h('div');
  const lookup = h('form', { class: 'section' }, h('h2', null, 'Look up an account'), h('p', null, 'Suspend or restore a named account. Masked posts are never linked to an account, so they can’t be looked up.'),
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'flex-start' } }, h('div', { class: 'field', style: { flex: 1, marginBottom: 0 } }, inp, h('label', { for: 'lookup-user' }, 'Username')),
      h('button', { class: 'btn btn-solid btn-lg', type: 'submit', style: { marginTop: '4px' } }, 'Look up')), result);
  const showUser = (u) => {
    const act = h('button', { type: 'button', class: 'btn ' + (u.banned ? 'btn-outline' : 'btn-danger') }, u.banned ? 'Restore account' : 'Suspend account');
    act.addEventListener('click', async () => {
      if (!(await confirmBox(u.banned ? `Restore @${u.username}?` : `Suspend @${u.username}?`, u.banned ? 'They’ll be able to log in again and their posts will reappear.' : 'They’ll be logged out, can’t log in, and their named posts are hidden.', u.banned ? 'Restore' : 'Suspend', !u.banned))) return;
      try { const r = await api(`/api/admin/users/${u.username}/ban`, { method: 'POST', body: { on: !u.banned } }); u.banned = r.banned; loadSide().then(renderSide); toast(r.banned ? 'Account suspended' : 'Account restored'); showUser(u); loadLog(); } catch (x) { fail(x); }
    });
    clear(result).append(h('div', { class: 'person', style: { padding: '14px 0 0' } }, avatar(u, 44),
      h('div', { class: 'who' }, h('div', { class: 'nm' }, h('span', null, u.display_name), adminBadge(u)), h('div', { class: 'hd' }, `@${u.username} · ${u.banned ? 'Suspended' : 'Active'} · joined ${ago(u.created_at)}`)),
      u.admin ? h('span', { class: 'pill' }, 'Admin') : act));
  };
  lookup.addEventListener('submit', async (e) => {
    e.preventDefault();
    try { showUser((await api('/api/admin/users/' + encodeURIComponent(inp.value.trim().replace(/^@/, '')))).user); }
    catch (x) { clear(result).append(h('p', { class: 'form-error', style: { margin: '12px 0 0' } }, x.message)); }
  });
  main.append(lookup);
  // reports
  const { items } = await api('/api/admin/reports');
  main.append(h('h2', { style: { margin: '8px 4px 0', fontSize: '20px' } }, 'Open reports'));
  if (!items.length) main.append(emptyState('All clear', 'No open reports. Nice.', null, 'check'));
  const byPost = new Map();
  for (const r of items) { const k = r.post?.id ?? 'gone' + r.id; if (!byPost.has(k)) byPost.set(k, []); byPost.get(k).push(r); }
  for (const group of byPost.values()) {
    const r = group[0];
    const box = h('section', { class: 'section', style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    const resolveAll = async () => { for (const g of group) await api(`/api/admin/reports/${g.id}/resolve`, { method: 'POST' }); box.remove(); loadLog(); };
    box.append(
      h('div', null, h('b', null, [...new Set(group.map((g) => g.reason))].join(', ')), h('span', { class: 'muted' }, ` · ${plural(group.length, 'report')} · latest ${ago(r.created_at)}`)),
      r.post ? postCard(r.post) : h('p', { class: 'muted', style: { margin: 0 } }, 'Post already deleted.'),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
        r.post ? h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => { if (!(await confirmBox('Delete this post?', 'It will be removed for everyone.', 'Delete'))) return; try { await api('/api/posts/' + r.post.id, { method: 'DELETE' }); await resolveAll(); toast('Post deleted'); } catch (x) { fail(x); } } }, 'Delete post') : null,
        r.post && r.post.anon ? h('button', { type: 'button', class: 'btn btn-outline', onclick: async () => { if (!(await confirmBox('Turn off Mask mode for this author?', 'They won’t be able to post anonymously again. You won’t learn who they are.', 'Turn off'))) return; try { await api(`/api/admin/posts/${r.post.id}/mask-ban`, { method: 'POST' }); await resolveAll(); toast('Mask mode turned off for that author'); } catch (x) { fail(x); } } }, 'Turn off their Mask mode') : null,
        r.post && !r.post.anon && r.author && r.author !== state.me.username ? h('button', { type: 'button', class: 'btn btn-outline', onclick: async () => { if (!(await confirmBox(`Suspend @${r.author}?`, 'They’ll be logged out and their named posts hidden.', 'Suspend'))) return; try { await api(`/api/admin/users/${r.author}/ban`, { method: 'POST', body: { on: true } }); await resolveAll(); toast('Account suspended'); } catch (x) { fail(x); } } }, `Suspend @${r.author}`) : null,
        h('button', { type: 'button', class: 'btn btn-outline', onclick: () => resolveAll().then(() => toast('Reports dismissed')).catch(fail) }, 'Dismiss')));
    main.append(box);
  }
  // audit log
  const logBox = h('div');
  const loadLog = async () => {
    const { items: log } = await api('/api/admin/log').catch(() => ({ items: [] }));
    clear(logBox).append(log.length ? h('ul', { class: 'log' }, log.map((l) => h('li', null, h('b', null, '@' + l.admin), ' ', l.detail, h('span', { class: 'muted' }, ' · ' + ago(l.created_at)))))
      : h('p', { class: 'muted', style: { margin: 0 } }, 'No admin actions yet.'));
  };
  main.append(h('section', { class: 'section' }, h('h2', null, 'Action log'), h('p', null, 'Every moderation action, so admins stay accountable.'), logBox));
  loadLog();
}

// settings & profile editing
function setTheme(t) {
  localStorage.setItem('theme', t);
  const actual = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
  document.documentElement.dataset.theme = actual;
  document.querySelector('meta[name=theme-color]').content = actual === 'light' ? '#fbf6ef' : '#0e0a17';
}
function viewSettings(main) {
  main.append(colhead({ title: 'Settings', back: true }));
  const cur = localStorage.getItem('theme') || 'system';
  const opt = (v, label, ic) => h('label', null, h('input', { type: 'radio', name: 'theme', value: v, checked: cur === v, onchange: () => setTheme(v) }), icon(ic), label);
  main.append(h('section', { class: 'section' }, h('h2', null, 'Look'), h('p', null, `Night is plum and lantern-lit. Day is warm paper.`),
    h('div', { class: 'choice', role: 'radiogroup', 'aria-label': 'Theme' }, opt('dark', 'Night', 'moon'), opt('light', 'Day', 'sun'), opt('system', 'Match my device', 'settings'))));
  if (!state.me) {
    main.append(h('section', { class: 'section' }, h('h2', null, 'Account'), h('p', null, 'Log in to edit your profile and password.'), h('a', { class: 'btn btn-brand', href: '#/login' }, 'Log in')));
    return;
  }
  const onlineSw = h('input', { type: 'checkbox', checked: state.me.show_online, onchange: async () => {
    try { await api('/api/me', { method: 'PATCH', body: { show_online: onlineSw.checked } }); state.me.show_online = onlineSw.checked; toast(onlineSw.checked ? 'Others can see when you’re online' : 'Your online status is hidden'); }
    catch (x) { onlineSw.checked = !onlineSw.checked; fail(x); }
  } });
  const askSw = h('input', { type: 'checkbox', checked: state.me.ask_open, onchange: async () => {
    try { await api('/api/me', { method: 'PATCH', body: { ask_open: askSw.checked } }); state.me.ask_open = askSw.checked; toast(askSw.checked ? 'People can send you masked questions' : 'Masked questions are off'); }
    catch (x) { askSw.checked = !askSw.checked; fail(x); }
  } });
  main.append(h('section', { class: 'section' }, h('h2', null, 'Privacy'), h('p', null, 'Choose whether you appear in “Online now”, and whether people can ask you masked questions.'),
    h('div', { class: 'choice' }, h('label', null, onlineSw, 'Show when I’m online'), h('label', null, askSw, 'Let people ask me masked questions'))));
  main.append(h('section', { class: 'section' }, h('h2', null, 'Profile'), h('p', null, 'Change your photo, cover, name, bio and colour.'),
    h('button', { type: 'button', class: 'btn btn-outline', onclick: () => openEditProfile() }, icon('pen'), 'Edit profile')));
  const err = h('div', { class: 'form-error', role: 'alert' });
  const f = (id, label, ac) => h('div', { class: 'field' }, h('input', { id, name: id, type: 'password', autocomplete: ac, placeholder: ' ' }), h('label', { for: id }, label));
  const pform = h('form', { class: 'section', novalidate: true }, h('h2', null, 'Password'), h('p', null, 'At least 8 characters. Changing it logs you out on your other devices.'),
    f('current', 'Current password', 'current-password'), f('next', 'New password', 'new-password'), err,
    h('button', { class: 'btn btn-solid', type: 'submit' }, 'Save password'));
  pform.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    try { await api('/api/me/password', { method: 'POST', body: { current: pform.current.value, next: pform.next.value } }); pform.reset(); toast('Password changed'); }
    catch (x) { err.textContent = x.message; }
  });
  main.append(pform);
  const rpw = h('input', { id: 'rc-pw', type: 'password', autocomplete: 'current-password', placeholder: ' ' });
  const rerr = h('div', { class: 'form-error', role: 'alert' });
  const rform = h('form', { class: 'section', novalidate: true }, h('h2', null, 'Recovery code'),
    h('p', null, state.me.has_recovery ? 'You have a recovery code. Make a new one if you lost it; the old one stops working.' : 'You don’t have a recovery code yet. Make one now so you can reset your password if you forget it.'),
    h('div', { class: 'field' }, rpw, h('label', { for: 'rc-pw' }, 'Confirm with your password')), rerr,
    h('button', { class: 'btn btn-solid', type: 'submit' }, state.me.has_recovery ? 'Make a new recovery code' : 'Make my recovery code'));
  rform.addEventListener('submit', async (e) => {
    e.preventDefault(); rerr.textContent = '';
    try { const r = await api('/api/me/recovery-code', { method: 'POST', body: { password: rpw.value } }); rform.reset(); state.me.has_recovery = true; await showRecoveryCode(r.recovery_code); render(); }
    catch (x) { rerr.textContent = x.message; }
  });
  main.append(rform);
  main.append(h('section', { class: 'section' }, h('h2', null, 'Sessions'), h('p', null, `You’re logged in as @${state.me.username}.`),
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      h('button', { type: 'button', class: 'btn btn-outline', onclick: logout }, 'Log out'),
      h('button', { type: 'button', class: 'btn btn-outline', onclick: async () => {
        if (!(await confirmBox('Log out everywhere?', 'You’ll be logged out on every device, including this one.', 'Log out everywhere', false))) return;
        await api('/api/logout-all', { method: 'POST' }).catch(() => {}); state.me = null; location.hash = '#/login'; render();
      } }, 'Log out everywhere'))));
  if (!state.me.is_admin) {
    const code = h('input', { id: 'admin-code', type: 'password', autocomplete: 'off', placeholder: ' ' });
    const cerr = h('div', { class: 'form-error', role: 'alert' });
    const cform = h('form', { class: 'section' }, h('h2', null, 'Admin access'), h('p', null, 'If you run this site, enter the admin code you set on your server.'),
      h('div', { class: 'field' }, code, h('label', { for: 'admin-code' }, 'Admin code')), cerr, h('button', { class: 'btn btn-outline', type: 'submit' }, 'Become admin'));
    cform.addEventListener('submit', async (e) => {
      e.preventDefault(); cerr.textContent = '';
      try { await api('/api/admin/claim', { method: 'POST', body: { secret: code.value } }); await loadMe(); toast('You’re now an admin'); location.hash = '#/admin'; }
      catch (x) { cerr.textContent = x.message; }
    });
    main.append(cform);
  }
  const derr = h('div', { class: 'form-error', role: 'alert' });
  const dpw = h('input', { id: 'del-pw', type: 'password', autocomplete: 'current-password', placeholder: ' ' });
  const dform = h('form', { class: 'section', style: { borderColor: 'color-mix(in srgb, var(--danger) 45%, var(--border))' } },
    h('h2', null, 'Delete account'), h('p', null, 'Permanently deletes your profile, named posts, likes, follows and messages. Masked posts stay up, cut off from you, so their vanishing can’t reveal they were yours. Delete them first from your Masked tab if you want them gone. This can’t be undone.'),
    h('div', { class: 'field' }, dpw, h('label', { for: 'del-pw' }, 'Confirm with your password')), derr,
    h('button', { class: 'btn btn-danger', type: 'submit' }, 'Delete my account'));
  dform.addEventListener('submit', async (e) => {
    e.preventDefault(); derr.textContent = '';
    if (!(await confirmBox('Delete your account forever?', 'Everything you’ve posted and sent will be erased. There’s no undo.', 'Delete forever'))) return;
    try { await api('/api/me/delete', { method: 'POST', body: { password: dpw.value } }); state.me = null; location.hash = '#/'; toast('Your account was deleted'); render(); }
    catch (x) { derr.textContent = x.message; }
  });
  main.append(dform);
}

function openEditProfile() {
  const me = state.me;
  let avatarData, bannerData; // undefined = unchanged, null = removed, string = new
  let accent = me.accent;
  const bannerEl = h('div', { class: 'edit-banner' });
  const avatarHolder = h('div', { class: 'edit-avatar' });
  const paintBanner = () => {
    const src = bannerData === undefined ? me.banner : bannerData;
    bannerEl.style.backgroundImage = src ? `url("${src}")` : `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 25%, #0e0a17))`;
  };
  const paintAvatar = () => {
    const src = avatarData === undefined ? me.avatar : avatarData;
    clear(avatarHolder).append(avatar({ ...me, avatar: src, accent }, 104),
      h('div', { class: 'tools' }, h('button', { type: 'button', class: 'over-btn', 'aria-label': 'Change profile photo', onclick: async () => { const f = await pickFile(); if (!f) return; try { avatarData = await prepareImage(f, 400, 280e3); paintAvatar(); } catch (x) { fail(x); } } }, icon('camera'))));
  };
  bannerEl.append(h('div', { class: 'tools' },
    h('button', { type: 'button', class: 'over-btn', 'aria-label': 'Change cover photo', onclick: async () => { const f = await pickFile(); if (!f) return; try { bannerData = await prepareImage(f, 1500, 650e3); paintBanner(); } catch (x) { fail(x); } } }, icon('camera')),
    h('button', { type: 'button', class: 'over-btn', 'aria-label': 'Remove cover photo', onclick: () => { bannerData = null; paintBanner(); } }, icon('x'))));
  paintBanner(); paintAvatar();
  const field = (id, label, el, max) => {
    const count = max ? h('span', { class: 'count', 'aria-hidden': 'true' }, `${[...(el.value || '')].length}/${max}`) : null;
    if (max) el.addEventListener('input', () => { count.textContent = `${[...el.value].length}/${max}`; });
    return h('div', { class: 'field' }, el, h('label', { for: id }, label), count);
  };
  const name = h('input', { id: 'pf-name', value: me.display_name, maxlength: 50, placeholder: ' ', autocomplete: 'nickname' });
  const bio = h('textarea', { id: 'pf-bio', value: me.bio, maxlength: 160, placeholder: ' ', rows: 3 });
  const loc = h('input', { id: 'pf-loc', value: me.location, maxlength: 30, placeholder: ' ' });
  const web = h('input', { id: 'pf-web', value: me.website, maxlength: 100, placeholder: ' ', type: 'url', inputmode: 'url' });
  const colors = ['#e0244f', '#db2777', '#c026d3', '#7c3aed', '#4f46e5', '#2563eb', '#0891b2', '#059669', '#65a30d', '#d97706', '#ea580c', '#475569'];
  const swatches = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Profile colour' }, colors.map((c) =>
    h('label', { style: { background: c }, title: c }, h('input', { type: 'radio', name: 'accent', value: c, checked: c === me.accent, 'aria-label': 'Colour ' + c, onchange: () => { accent = c; paintBanner(); paintAvatar(); } }), icon('check'))));
  const err = h('div', { class: 'form-error', role: 'alert' });
  const save = h('button', { type: 'button', class: 'btn btn-solid' }, 'Save');
  save.addEventListener('click', async () => {
    err.textContent = ''; save.disabled = true;
    const body = { display_name: name.value, bio: bio.value, location: loc.value, website: web.value.trim(), accent };
    if (avatarData !== undefined) body.avatar = avatarData;
    if (bannerData !== undefined) body.banner = bannerData;
    if (body.website && !/^https?:\/\//.test(body.website)) body.website = 'https://' + body.website;
    try { await api('/api/me', { method: 'PATCH', body }); await loadMe(); closeModal(); toast('Profile saved'); render(); }
    catch (x) { err.textContent = x.message; save.disabled = false; }
  });
  openModal('Edit profile', h('div', null, bannerEl, avatarHolder,
    h('div', { class: 'modal-body' },
      field('pf-name', 'Name', name, 50), field('pf-bio', 'Bio', bio, 160), field('pf-loc', 'Location', loc, 30), field('pf-web', 'Website', web, 100),
      h('div', { class: 'muted', style: { fontSize: '13px', margin: '0 0 8px', fontWeight: 600 } }, 'Profile colour'), swatches, h('div', { style: { height: '12px' } }), err)), { headRight: save });
}

// auth
function viewAuth(main, mode) {
  if (state.me) { location.hash = '#/'; return; }
  const signup = mode === 'signup';
  document.title = `${signup ? 'Join' : 'Log in'} · ${SITE}`;
  const err = h('div', { class: 'form-error', role: 'alert' });
  const field = (id, label, attrs, hint) => h('div', { class: 'field' }, h('input', { id, name: id, placeholder: ' ', ...attrs, 'aria-describedby': hint ? id + '-hint' : null }), h('label', { for: id }, label), hint ? h('div', { class: 'hint', id: id + '-hint' }, hint) : null);
  const form = h('form', { novalidate: true },
    signup ? field('display_name', 'Your name', { maxlength: 50, autocomplete: 'name' }) : null,
    field('username', 'Username', { maxlength: 20, autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false', required: true }, signup ? '3–20 letters, numbers or underscores. This is your @handle.' : null),
    field('password', 'Password', { type: 'password', autocomplete: signup ? 'new-password' : 'current-password', required: true }, signup ? 'At least 8 characters.' : null),
    h('label', { class: 'remember' }, h('input', { type: 'checkbox', name: 'remember', checked: true }), h('span', null, 'Keep me logged in', h('small', null, 'Untick on shared or public computers'))),
    err,
    h('button', { class: 'btn btn-brand btn-lg btn-block', type: 'submit' }, signup ? 'Create my account' : 'Log in'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const username = form.username.value.trim().replace(/^@/, '');
    if (signup && !/^[A-Za-z0-9_]{3,20}$/.test(username)) { err.textContent = 'Username must be 3–20 letters, numbers or underscores.'; form.username.focus(); return; }
    if (signup && form.password.value.length < 8) { err.textContent = 'Password must be at least 8 characters.'; form.password.focus(); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const res = await api(signup ? '/api/signup' : '/api/login', { method: 'POST', body: { username, password: form.password.value, display_name: form.display_name?.value, remember: form.remember.checked } });
      await Promise.all([loadMe(), loadSide()]);
      location.hash = '#/';
      toast(signup ? `Welcome to ${SITE}, ${state.me.display_name}!` : `Welcome back, ${state.me.display_name}`);
      if (signup && res.recovery_code) setTimeout(() => showRecoveryCode(res.recovery_code).then(openEditProfile), 450);
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  });
  main.append(h('div', { class: 'auth' },
    h('div', { class: 'logo-mark', style: { width: '52px', height: '52px', fontSize: '28px' }, 'aria-hidden': 'true' }, 'a'),
    h('h1', null, signup ? 'Join Asiaras' : 'Welcome back'),
    h('p', { class: 'lede' }, signup ? 'Make a profile, follow people, and post with your name or in Mask mode.' : 'Log in to see what your people are up to.'),
    form,
    signup ? null : h('p', { class: 'alt', style: { marginTop: '14px' } }, h('a', { href: '#/recover' }, 'Forgot your password?')),
    h('p', { class: 'alt' }, signup ? 'Already have an account? ' : 'New here? ', h('a', { href: signup ? '#/login' : '#/signup' }, signup ? 'Log in' : 'Create an account'))));
  setTimeout(() => form.querySelector('input')?.focus(), 30);
}

function viewRecover(main) {
  if (state.me) { location.hash = '#/settings'; return; }
  document.title = `Reset password · ${SITE}`;
  const err = h('div', { class: 'form-error', role: 'alert' });
  const field = (id, label, attrs, hint) => h('div', { class: 'field' }, h('input', { id, name: id, placeholder: ' ', ...attrs, 'aria-describedby': hint ? id + '-hint' : null }), h('label', { for: id }, label), hint ? h('div', { class: 'hint', id: id + '-hint' }, hint) : null);
  const form = h('form', { novalidate: true },
    field('username', 'Username', { autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false' }),
    field('code', 'Recovery code', { autocomplete: 'one-time-code', autocapitalize: 'characters', spellcheck: 'false' }, 'The code you saved when you signed up, like K7Q2-M9XD-4PLA-8WNE. Site owner: you can use your admin code instead.'),
    field('new_password', 'New password', { type: 'password', autocomplete: 'new-password' }, 'At least 8 characters.'),
    h('label', { class: 'remember' }, h('input', { type: 'checkbox', name: 'remember', checked: true }), h('span', null, 'Keep me logged in', h('small', null, 'Untick on shared or public computers'))),
    err, h('button', { class: 'btn btn-brand btn-lg btn-block', type: 'submit' }, 'Set new password'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    if (form.new_password.value.length < 8) { err.textContent = 'New password must be at least 8 characters.'; form.new_password.focus(); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const r = await api('/api/recover', { method: 'POST', body: { username: form.username.value, code: form.code.value.trim(), new_password: form.new_password.value, remember: form.remember.checked } });
      await Promise.all([loadMe(), loadSide()]);
      location.hash = '#/';
      toast('Password changed. You’re logged in.');
      setTimeout(() => showRecoveryCode(r.recovery_code, { title: 'Your new recovery code', intro: 'Your old recovery code no longer works. Save this new one somewhere safe.' }), 400);
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  });
  main.append(h('div', { class: 'auth' },
    h('div', { class: 'logo-mark', style: { width: '52px', height: '52px', fontSize: '28px' }, 'aria-hidden': 'true' }, 'a'),
    h('h1', null, 'Reset your password'),
    h('p', { class: 'lede' }, 'Use the recovery code you saved when you made your account.'),
    form, h('p', { class: 'alt' }, h('a', { href: '#/login' }, 'Back to log in'))));
  setTimeout(() => form.querySelector('input')?.focus(), 30);
}

async function logout() {
  await api('/api/logout', { method: 'POST' }).catch(() => {});
  state.me = null;
  location.hash = '#/';
  toast('You’re logged out');
  render();
}

// ===================== Live updates (Server-Sent Events) =====================
let live = null, liveFor = null;
function connectLive() {
  const who = state.me?.username || '';
  if (live && liveFor === who) return;
  live?.close();
  liveFor = who;
  live = new EventSource('/api/stream');
  const on = (ev, fn) => live.addEventListener(ev, (e) => { try { fn(JSON.parse(e.data)); } catch { /* ignore */ } });
  on('alert', async (d) => {
    await loadMe(); renderTopbar(); renderTabbar(); renderLeft();
    if (state.route.name !== 'notifications') toast(d.type === 'question' ? 'You got a new masked question' : 'New alert');
  });
  on('question', async () => { await loadMe(); renderLeft(); });
  on('dm', async (d) => {
    window.dispatchEvent(new CustomEvent('asiaras:dm', { detail: d }));
    const viewing = state.route.name === 'chat' && state.route.user?.toLowerCase() === d.with.toLowerCase();
    if (!viewing && !d.message.mine) { await loadMe(); renderTopbar(); renderTabbar(); toast(`New message from @${d.with}`); }
  });
  on('typing', (d) => window.dispatchEvent(new CustomEvent('asiaras:typing', { detail: d })));
  on('counts', (d) => {
    for (const card of document.querySelectorAll(`article.post[data-id="${d.id}"]`)) {
      const set = (sel, n) => { const el = card.querySelector(`${sel} .n`); if (el) el.textContent = n ? fmt(n) : ''; };
      set('.act.reply', d.replies); set('.act.repost', d.reposts); set('.act.like', d.likes);
    }
    skySoon();
  });
  on('poll', (d) => { for (const w of document.querySelectorAll(`.poll[data-post="${d.id}"]`)) w._update?.(d); });
  on('post', () => { window.dispatchEvent(new CustomEvent('asiaras:post')); skySoon(); });
  on('rooftop', (d) => window.dispatchEvent(new CustomEvent('asiaras:rooftop', { detail: d })));
  on('rooftop-del', (d) => window.dispatchEvent(new CustomEvent('asiaras:rooftop-del', { detail: d })));
}
let skyTimer;
const skySoon = () => { clearTimeout(skyTimer); skyTimer = setTimeout(() => skyRefresh?.(), 1500); };

// ===================== Polls =====================
function pollEditor() {
  const box = h('div', { class: 'poll-editor', hidden: true });
  const list = h('div', { class: 'poll-opts' });
  const addBtn = h('button', { type: 'button', class: 'btn btn-outline btn-sm-x' }, icon('plus'), 'Add option');
  const addOpt = (v = '') => {
    const n = list.children.length + 1;
    const inp = h('input', { class: 'poll-in', maxlength: 40, placeholder: `Option ${n}`, 'aria-label': `Poll option ${n}`, value: v });
    list.append(inp);
    addBtn.hidden = list.children.length >= 4;
    return inp;
  };
  addBtn.addEventListener('click', () => addOpt().focus());
  box.append(h('div', { class: 'poll-head' }, icon('poll'), h('b', null, 'Poll'), h('span', { class: 'muted' }, '2–4 options')), list, addBtn);
  const reset = () => { clear(list); addOpt(); addOpt(); };
  reset();
  return {
    el: box,
    get active() { return !box.hidden; },
    toggle() { box.hidden = !box.hidden; if (!box.hidden) list.querySelector('input')?.focus(); },
    values() { return [...list.querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean); },
    reset() { box.hidden = true; reset(); },
  };
}
function pollWidget(p) {
  const w = h('div', { class: 'poll', 'data-post': p.id, role: 'group', 'aria-label': 'Poll' });
  let poll = p.poll;
  const paint = () => {
    clear(w);
    const showResults = poll.voted !== null || p.mine || !state.me;
    poll.options.forEach((o, i) => {
      const pct = poll.total ? Math.round((o.votes / poll.total) * 100) : 0;
      const color = MOODS[p.mood]?.color || 'var(--lantern)';
      if (showResults) {
        w.append(h('div', { class: 'poll-row' + (poll.voted === i ? ' picked' : '') },
          h('span', { class: 'poll-bar', style: { width: pct + '%', '--c': color } }),
          h('span', { class: 'poll-text' }, o.text, poll.voted === i ? h('span', { class: 'sr-only' }, ' (your vote)') : null, poll.voted === i ? icon('check', 14) : null),
          h('span', { class: 'poll-pct' }, pct + '%')));
      } else {
        w.append(h('button', { type: 'button', class: 'poll-choice', onclick: async (e) => {
          e.stopPropagation();
          if (!requireLogin('vote in polls')) return;
          try { const r = await api(`/api/posts/${p.id}/vote`, { method: 'POST', body: { idx: i } }); poll = r.poll; p.poll = poll; paint(); } catch (x) { fail(x); }
        } }, o.text));
      }
    });
    w.append(h('div', { class: 'poll-meta muted' }, plural(poll.total, 'vote'), poll.voted === null && state.me && !p.mine ? ' · tap to vote' : ''));
  };
  w._update = (d) => { poll = { ...poll, options: d.options, total: d.total }; p.poll = poll; paint(); };
  w.addEventListener('click', (e) => e.stopPropagation());
  paint();
  return w;
}

// ===================== Ask Me Masked =====================
function askBox(u) {
  const ta = h('textarea', { rows: 2, maxlength: 300, placeholder: `Ask @${u.username} anything…`, 'aria-label': `Masked question for @${u.username}` });
  const send = h('button', { type: 'submit', class: 'btn btn-brand', disabled: true }, icon('mask'), 'Send masked');
  ta.addEventListener('input', () => { send.disabled = !ta.value.trim(); });
  const form = h('form', { class: 'ask-box' },
    h('div', { class: 'ask-head' }, icon('mask'), h('b', null, `Ask @${u.username} a masked question`)),
    h('p', { class: 'muted' }, 'They’ll never see who asked. If they answer, it shows up in their Q&A.'), ta,
    h('div', { class: 'ask-foot' }, h('span', { class: 'muted small-note' }, '300 characters'), send));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireLogin('ask questions')) return;
    send.disabled = true;
    try { await api(`/api/users/${encodeURIComponent(u.username)}/ask`, { method: 'POST', body: { body: ta.value } }); ta.value = ''; toast('Question sent, masked'); }
    catch (x) { fail(x); send.disabled = false; }
  });
  return form;
}
function qaCard(q, { inbox = false, onDone } = {}) {
  const card = h('article', { class: 'qa' + (inbox ? ' inbox' : '') });
  card.append(h('div', { class: 'qa-q' }, h('span', { class: 'avatar anon', style: { width: '34px', height: '34px' } }, icon('mask')),
    h('div', null, h('div', { class: 'qa-who' }, 'Masked question', q.asked_by_me ? h('span', { class: 'mine-pill' }, 'You asked') : null, h('span', { class: 'muted' }, ' · ' + ago(q.created_at))), h('p', null, rich(q.body)))));
  if (q.answer) card.append(h('div', { class: 'qa-a' }, h('p', null, rich(q.answer)), h('span', { class: 'muted' }, 'Answered ' + agoPhrase(q.answered_at))));
  if (inbox) {
    const ta = h('textarea', { rows: 2, maxlength: 500, placeholder: 'Write your answer…', 'aria-label': 'Your answer' });
    const ans = h('button', { type: 'submit', class: 'btn btn-brand', disabled: true }, 'Answer publicly');
    ta.addEventListener('input', () => { ans.disabled = !ta.value.trim(); });
    const del = h('button', { type: 'button', class: 'btn btn-outline' }, 'Delete');
    const ban = h('button', { type: 'button', class: 'btn btn-outline danger-text' }, icon('ban'), 'Stop this sender');
    const form = h('form', { class: 'qa-answer' }, ta, h('div', { class: 'qa-actions' }, ans, del, ban));
    form.addEventListener('submit', async (e) => { e.preventDefault(); ans.disabled = true; try { await api(`/api/questions/${q.id}/answer`, { method: 'POST', body: { answer: ta.value } }); toast('Answered. It’s on your Q&A now.'); card.remove(); onDone?.(); } catch (x) { fail(x); ans.disabled = false; } });
    del.addEventListener('click', async () => { try { await api('/api/questions/' + q.id, { method: 'DELETE' }); card.remove(); onDone?.(); toast('Question deleted'); } catch (x) { fail(x); } });
    ban.addEventListener('click', async () => {
      if (!(await confirmBox('Stop this sender?', 'Whoever sent this won’t be able to ask anyone questions or use Mask mode again. You still won’t find out who it was.', 'Stop them'))) return;
      try { await api(`/api/questions/${q.id}/mask-ban`, { method: 'POST' }); card.remove(); onDone?.(); toast('Done. They can’t send masked questions any more.'); } catch (x) { fail(x); }
    });
    card.append(form);
  }
  return card;
}
async function viewQuestions(main) {
  if (!state.me) return viewAuth(main, 'login');
  main.append(colhead({ title: 'Questions', sub: 'Masked questions people sent you', back: true,
    right: h('a', { class: 'btn btn-outline', href: `#/u/${state.me.username}/qa` }, 'Your Q&A') }));
  if (!state.me.ask_open) main.append(h('div', { class: 'notice' }, 'You’ve turned off new questions. ', h('a', { class: 'link', href: '#/settings' }, 'Turn them back on in Settings.')));
  const { items } = await api('/api/me/questions');
  if (!items.length) { main.append(emptyState('No questions yet', 'Share your profile so people can ask you anything, masked.', h('button', { type: 'button', class: 'btn btn-brand btn-lg', onclick: () => copyLink(`/#/u/${state.me.username}`) }, 'Copy my profile link'), 'mask')); return; }
  const list = h('div', { class: 'feed' });
  const refresh = () => loadMe().then(() => { renderLeft(); renderTopbar(); });
  for (const q of items) list.append(qaCard(q, { inbox: true, onDone: refresh }));
  main.append(list);
}

// ===================== Rooftop live chat =====================
async function viewRooftop(main) {
  document.title = `Rooftop · ${SITE}`;
  const data = await api('/api/rooftop');
  const sub = h('span');
  const tick = () => { const ms = data.wipes_at - Date.now(); const hh = Math.max(0, Math.floor(ms / 3600e3)), mm = Math.max(0, Math.floor((ms % 3600e3) / 60e3)); sub.textContent = `Live chat · wipes clean at sunrise in ${hh}h ${mm}m`; if (ms <= 0) render(); };
  tick();
  const timer = setInterval(tick, 30e3);
  onLeave(() => clearInterval(timer));
  const list = h('div', { class: 'roof-list', role: 'log', 'aria-live': 'polite', 'aria-label': 'Rooftop messages' });
  const seen = new Set();
  const add = (m, scroll = true) => {
    if (seen.has(m.id)) return;
    seen.add(m.id);
    list.querySelector('.empty')?.remove();
    const row = h('div', { class: 'roof-msg' + (m.anon ? ' masked' : '') + (m.mine ? ' mine' : ''), 'data-id': m.id },
      m.anon ? avatar(m.author, 34) : h('a', { href: '#/u/' + m.author.username, 'aria-hidden': 'true', tabindex: '-1' }, avatar(m.author, 34)),
      h('div', { class: 'roof-body' },
        h('div', { class: 'roof-who' }, m.anon ? h('span', { class: 'anon-pill' }, icon('mask', 12), 'Masked') : h('a', { href: '#/u/' + m.author.username }, m.author.display_name), adminBadge(m.author), h('span', { class: 'muted' }, ' · ' + ago(m.created_at)), m.mine && m.anon ? h('span', { class: 'mine-pill' }, 'You') : null),
        h('p', null, rich(m.body))),
      m.can_delete ? h('button', { type: 'button', class: 'icon-btn roof-del', 'aria-label': 'Delete message', onclick: async () => { try { await api('/api/rooftop/' + m.id, { method: 'DELETE' }); row.remove(); } catch (x) { fail(x); } } }, icon('trash')) : null);
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
    list.append(row);
    if (scroll && atBottom) list.scrollTop = list.scrollHeight;
  };
  if (!data.items.length) list.append(h('div', { class: 'empty' }, h('h2', null, 'The rooftop is quiet'), h('p', null, 'Say something. Everything here disappears at sunrise.')));
  data.items.forEach((m) => add(m, false));
  const onMsg = (e) => add(e.detail);
  const onDel = (e) => { list.querySelector(`.roof-msg[data-id="${e.detail.id}"]`)?.remove(); };
  window.addEventListener('asiaras:rooftop', onMsg);
  window.addEventListener('asiaras:rooftop-del', onDel);
  onLeave(() => { window.removeEventListener('asiaras:rooftop', onMsg); window.removeEventListener('asiaras:rooftop-del', onDel); });
  let anon = false;
  const ta = h('textarea', { rows: 1, maxlength: 300, placeholder: state.me ? 'Say something to the rooftop…' : 'Log in to join the rooftop chat', disabled: !state.me, 'aria-label': 'Rooftop message' });
  const maskBtn = h('button', { type: 'button', class: 'anon-toggle', 'aria-pressed': 'false', 'aria-label': 'Mask mode: send without your name', title: 'Send without your name' }, h('span', { class: 'knob' }), icon('mask'), h('span', { class: 'lbl-short' }, 'Mask'));
  if (!state.me || state.me.mask_banned) maskBtn.hidden = true;
  maskBtn.addEventListener('click', () => { anon = !anon; maskBtn.setAttribute('aria-pressed', String(anon)); form.classList.toggle('masked', anon); ta.placeholder = anon ? 'Say it masked…' : 'Say something to the rooftop…'; ta.focus(); });
  const send = h('button', { type: 'submit', class: 'icon-btn', 'aria-label': 'Send', disabled: true }, icon('send'));
  ta.addEventListener('input', () => { send.disabled = !ta.value.trim(); ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!send.disabled) form.requestSubmit(); } });
  const form = h('form', { class: 'chat-form roof-form' }, maskBtn, ta, send);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = ta.value; send.disabled = true;
    try { const { message } = await api('/api/rooftop', { method: 'POST', body: { body, anon } }); add(message); list.scrollTop = list.scrollHeight; ta.value = ''; ta.style.height = 'auto'; }
    catch (x) { fail(x); send.disabled = false; }
    ta.focus();
  });
  main.append(h('div', { class: 'chat roof' },
    colhead({ title: 'Rooftop', sub, back: false, right: state.me ? null : h('a', { class: 'btn btn-brand', href: '#/login' }, 'Log in') }),
    list, form));
  requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
}

// ===================== Profile extras: badges, streak, mood calendar =====================
const BADGE_ICONS = { founding: 'star', owl: 'moon', lamplighter: 'lantern', star: 'sparkle', heart: 'heart', chatter: 'reply', qa: 'mask' };
function profileExtras(u, mount) {
  api(`/api/users/${encodeURIComponent(u.username)}/extras`).then((x) => {
    const row = h('div', { class: 'badges', 'aria-label': 'Badges' });
    if (x.streak >= 2) row.append(h('span', { class: 'badge-chip streak', title: 'Days in a row with a post' }, icon('flame', 15), `${x.streak}-day streak`));
    for (const b of x.badges) row.append(h('span', { class: 'badge-chip', title: b.desc, tabindex: '0', 'aria-label': `${b.label}: ${b.desc}` }, icon(BADGE_ICONS[b.id] || 'star', 15), b.label));
    if (row.children.length) mount.append(row);
    mount.append(moodCalendar(x.calendar, u));
  }).catch(() => {});
}
function moodCalendar(cal, u) {
  const byDate = new Map(cal.map((c) => [c.date, c]));
  const weeks = 26;
  const today = new Date();
  const start = new Date(today); start.setDate(start.getDate() - (weeks * 7 - 1) - today.getDay());
  const grid = h('div', { class: 'cal-grid', role: 'img' });
  const counts = {};
  let active = 0;
  for (let i = 0; i < weeks * 7 + today.getDay() + 1; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (d > today) break;
    const key = d.toLocaleDateString('en-CA');
    const c = byDate.get(key);
    if (c) { active++; if (c.mood) counts[c.mood] = (counts[c.mood] || 0) + 1; }
    const color = c ? (MOODS[c.mood]?.color || 'var(--muted)') : null;
    grid.append(h('span', { class: 'cal-cell' + (c ? ' on' : ''), style: color ? { background: color, opacity: String(Math.min(1, 0.55 + c.n * 0.15)) } : null, title: `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: ${c ? `${plural(c.n, 'post')}${c.mood ? ', ' + MOODS[c.mood].label : ''}` : 'no posts'}` }));
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  grid.setAttribute('aria-label', `Mood calendar for the last 6 months: posted on ${plural(active, 'day')}. ${top.length ? 'Most common moods: ' + top.map(([k, n]) => `${MOODS[k].label} (${n} days)`).join(', ') + '.' : ''}`);
  const legend = h('div', { class: 'cal-legend' }, top.map(([k]) => moodChip(k)), h('span', { class: 'muted' }, active ? `${plural(active, 'active day')} in 6 months` : 'No posts in the last 6 months'));
  const det = h('details', { class: 'cal' }, h('summary', null, icon('calendar', 16), 'Mood calendar'), grid, legend);
  if (u.is_me || active) det.open = active > 0;
  return det;
}

// ---------- router ----------
function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const params = new URLSearchParams(qs);
  const [a, b, c] = parts;
  if (!a) { const mood = MOODS[params.get('mood')] ? params.get('mood') : ''; return { name: 'home', mood, tab: params.get('tab') === 'following' ? 'following' : 'foryou' }; }
  if (a === 'explore') return { name: 'explore', params };
  if (a === 'tag' && b) return { name: 'explore', params: new URLSearchParams({ q: '#' + b }) };
  if (a === 'notifications') return { name: 'notifications', tab: b };
  if (a === 'messages') return b ? { name: 'chat', user: b } : { name: 'messages' };
  if (a === 'u' && b) return ['followers', 'following'].includes(c) ? { name: 'follows', user: b, list: c } : { name: 'profile', user: b, tab: ['replies', 'media', 'likes', 'masked', 'qa'].includes(c) ? c : 'posts' };
  if (a === 'p' && b) return { name: 'post', id: b };
  if (['bookmarks', 'settings', 'admin', 'login', 'signup', 'recover', 'rooftop', 'questions'].includes(a)) return { name: a };
  return { name: 'notfound' };
}

const TITLES = { home: 'Home', explore: 'Discover', notifications: 'Alerts', messages: 'Inbox', bookmarks: 'Kept', rooftop: 'Rooftop', questions: 'Questions', settings: 'Settings', admin: 'Admin' };
let seq = 0;
async function render() {
  const my = ++seq;
  state.softNav = null;
  connectLive();
  for (const fn of cleanups.splice(0)) { try { fn(); } catch { /* ignore */ } }
  closeMenu(false);
  state.route = parseRoute();
  const r = state.route;
  if (r.name === 'home') { if (state.mood !== r.mood) state.refocusMood = r.mood; state.mood = r.mood; }
  document.title = `${TITLES[r.name] || 'Home'} · ${SITE}`;
  renderTopbar(); renderLeft(); renderTabbar(); renderSide(); renderGuestbar();
  const main = $('#main');
  // Build the page off-screen, then swap it in only if the user hasn't navigated elsewhere meanwhile.
  const view = h('div', { class: 'center', style: { display: 'contents' } });
  const spinner = setTimeout(() => { if (my === seq) clear(main).append(h('div', { class: 'loader' }, h('div', { class: 'spinner', role: 'progressbar', 'aria-label': 'Loading' }))); }, 150);
  try {
    switch (r.name) {
      case 'home': viewHome(view); break;
      case 'explore': await viewExplore(view, r.params); break;
      case 'notifications': await viewNotifications(view, r.tab); break;
      case 'messages': await viewMessages(view); break;
      case 'chat': await viewChat(view, r.user); break;
      case 'bookmarks': await viewBookmarks(view); break;
      case 'profile': await viewProfile(view, r.user, r.tab); break;
      case 'follows': await viewFollows(view, r.user, r.list); break;
      case 'post': await viewPost(view, r.id); break;
      case 'settings': viewSettings(view); break;
      case 'admin': await viewAdmin(view); break;
      case 'login': case 'signup': viewAuth(view, r.name); break;
      case 'recover': viewRecover(view); break;
      case 'rooftop': await viewRooftop(view); break;
      case 'questions': await viewQuestions(view); break;
      default: document.title = `Not found · ${SITE}`; view.append(colhead({ title: 'Not found', back: true }), emptyState('This page wandered off', 'The link may be broken, or the page was removed.', h('a', { class: 'btn btn-brand btn-lg', href: '#/' }, 'Go home')));
    }
  } catch (x) {
    const nf = x.status === 404 || x.status === 403;
    if (nf) document.title = `Not found · ${SITE}`;
    clear(view).append(colhead({ title: nf ? 'Not found' : 'Oops', back: true }),
      emptyState(nf ? 'This page wandered off' : 'Something went wrong', x.message,
        nf ? h('a', { class: 'btn btn-brand btn-lg', href: '#/' }, 'Go home') : h('button', { type: 'button', class: 'btn btn-brand btn-lg', onclick: render }, 'Try again'), nf ? 'compass' : 'x'));
  }
  clearTimeout(spinner);
  if (my !== seq) return;
  clear(main).append(...view.childNodes);
  if (!main.querySelector('h1')) main.prepend(h('h1', { class: 'sr-only' }, document.title.split(' · ')[0] || SITE));
}

new MutationObserver(() => addPasswordToggles(document.body)).observe(document.body, { childList: true, subtree: true });
window.addEventListener('hashchange', () => {
  closeModal();
  const next = parseRoute();
  if (state.softNav) {
    let handled = false;
    try { handled = state.softNav(next) === true; } catch { handled = false; }
    if (handled) { state.route = next; renderTopbar(); renderTabbar(); return; }
  }
  window.scrollTo(0, 0);
  render();
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if ((localStorage.getItem('theme') || 'system') === 'system') setTheme('system'); });
document.querySelector('.skip')?.addEventListener('click', (e) => { e.preventDefault(); const m = $('#main'); m.focus(); m.scrollIntoView(); });
document.addEventListener('keydown', (e) => {
  if (e.target?.closest?.('input, textarea, select, [contenteditable]') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'n' && state.me) { e.preventDefault(); openCompose(); }
  if (e.key === '/') { e.preventDefault(); location.hash = '#/explore'; }
  if (e.key === 'j' || e.key === 'k') {
    const posts = [...document.querySelectorAll('#main article.post[tabindex]')];
    if (!posts.length) return;
    const i = posts.indexOf(document.activeElement);
    const nextEl = posts[Math.max(0, Math.min(posts.length - 1, i + (e.key === 'j' ? 1 : -1)))] || posts[0];
    nextEl.focus(); nextEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
});

// Keep badges and "online now" fresh.
setInterval(async () => {
  if (document.hidden || !state.me) return;
  const before = `${state.me.unread}/${state.me.unread_dm}`;
  await loadMe();
  if (state.me && `${state.me.unread}/${state.me.unread_dm}` !== before) { renderTopbar(); renderTabbar(); }
}, 30000);
setInterval(() => { if (!document.hidden) loadSide().then(renderSide); }, 90000);

// Tell people when a newer version has been deployed, so long-open tabs don't run old code.
let bootVersion = null;
async function checkVersion() {
  try {
    const { version } = await api('/api/version');
    if (!bootVersion) { bootVersion = version; return; }
    if (version !== bootVersion && !document.querySelector('.update-bar')) {
      document.body.append(h('div', { class: 'update-bar', role: 'status' }, 'A new version of Asiaras is ready.',
        h('button', { type: 'button', class: 'btn btn-solid', onclick: () => location.reload() }, 'Reload')));
    }
  } catch { /* offline */ }
}
setInterval(() => { if (!document.hidden) checkVersion(); }, 5 * 60e3);
checkVersion();

setTheme(localStorage.getItem('theme') || 'system');
await Promise.all([loadMe(), loadSide()]);
render();
