// Hangout front-end — plain JS, no build step.
const SITE = 'Hangout';
const MAX_POST = 500;

// ---------- icons (Lucide, MIT) ----------
const ICONS = {
  home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  settings: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  quote: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  sparkles: '<path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9Z"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
};
function icon(name, size) {
  const s = document.createElement('span');
  s.className = 'icon';
  s.setAttribute('aria-hidden', 'true');
  if (size) s.style.width = s.style.height = size + 'px';
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  return s;
}

// ---------- DOM helper ----------
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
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

// ---------- API ----------
async function api(path, { method = 'GET', body } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body ?? {}); }
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong'); e.status = res.status; throw e; }
  return data;
}

// ---------- utils ----------
let toastTimer;
function toast(msg, isError = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = 'toast'), 2600);
}
function timeAgo(ms) {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  if (s < 604800) return Math.floor(s / 86400) + 'd';
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
const fullDate = (ms) => new Date(ms).toLocaleString();
const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n));

function avatar(u, size = 40, opts = {}) {
  const el = h('span', { class: 'avatar' + (opts.square ? ' sq' : ''), style: { width: size + 'px', height: size + 'px', fontSize: Math.round(size * 0.4) + 'px', background: u.avatar ? 'var(--panel-3)' : u.accent || '#e11d48' } });
  if (u.avatar) el.append(h('img', { src: u.avatar, alt: '', loading: 'lazy', width: size, height: size }));
  else el.append((u.display_name || u.username || '?').trim().charAt(0));
  if (opts.online && u.online) el.append(h('span', { class: 'dot-online', title: 'Online now' }));
  return el;
}

function rich(text) {
  const frag = document.createDocumentFragment();
  const re = /(https?:\/\/[^\s<]+[^\s<.,:;"')\]!?])|(^|[^\w&])#(\w{2,30})|(^|[^\w])@(\w{3,20})/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m[1]) {
      frag.append(text.slice(last, m.index));
      frag.append(h('a', { href: m[1], target: '_blank', rel: 'noopener noreferrer nofollow ugc', onclick: (e) => e.stopPropagation() }, m[1].replace(/^https?:\/\//, '')));
    } else if (m[3]) {
      frag.append(text.slice(last, m.index) + m[2]);
      frag.append(h('a', { href: '#/tag/' + m[3].toLowerCase(), onclick: (e) => e.stopPropagation() }, '#' + m[3]));
    } else {
      frag.append(text.slice(last, m.index) + m[4]);
      frag.append(h('a', { href: '#/u/' + m[5], onclick: (e) => e.stopPropagation() }, '@' + m[5]));
    }
    last = re.lastIndex;
  }
  frag.append(text.slice(last));
  return frag;
}

function readFile(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
}
async function prepareImage(file, maxDim, maxBytes) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error('Pick a PNG, JPEG, WebP or GIF image');
  const raw = await readFile(file);
  if (file.type === 'image/gif' && file.size <= maxBytes) return raw; // keep animation
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read that image')); i.src = raw; });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  for (const qy of [0.86, 0.75, 0.6, 0.45]) {
    const out = c.toDataURL('image/jpeg', qy);
    if (out.length * 0.75 <= maxBytes) return out;
  }
  throw new Error('That image is too large');
}
function pickFile() {
  return new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', style: { display: 'none' } });
    inp.addEventListener('change', () => { resolve(inp.files[0] || null); inp.remove(); });
    document.body.append(inp);
    inp.click();
  });
}
function requireLogin(what) {
  if (state.me) return true;
  toast(`Log in or sign up to ${what}`);
  location.hash = '#/login';
  return false;
}

// ---------- state ----------
const state = { me: null, sidebar: null, route: null };

async function loadMe() {
  try { state.me = (await api('/api/me')).user; } catch { state.me = null; }
}
async function loadSidebar() {
  try { state.sidebar = await api('/api/sidebar'); } catch { /* keep old */ }
}

// ---------- chrome: header, nav, sidebars ----------
function renderHeader() {
  const me = state.me;
  const links = clear($('#userLinks'));
  if (me) {
    links.append(
      h('a', { href: '#/u/' + me.username, class: 'hide-sm' }, avatar(me, 24), me.display_name),
      h('a', { href: '#/settings', 'aria-label': 'Settings' }, icon('settings')),
      h('button', { type: 'button', onclick: logout, 'aria-label': 'Log out' }, icon('logout'), h('span', { class: 'hide-sm' }, 'Log out')),
    );
  } else {
    links.append(
      h('span', { class: 'muted hide-sm' }, 'Guest'),
      h('a', { href: '#/login' }, icon('login'), 'Log in'),
      h('a', { href: '#/signup', class: 'cta' }, 'Sign up free'),
    );
  }
  const nav = clear($('#mainNav'));
  const r = state.route.name;
  const item = (href, label, ic, active, extra) =>
    h('a', { href, 'aria-current': active ? 'page' : null }, icon(ic), label, extra);
  nav.append(
    item('#/', 'Home', 'home', r === 'home'),
    item('#/popular', 'Popular', 'flame', r === 'popular'),
    item('#/members', 'Members', 'users', r === 'members'),
  );
  if (me) {
    nav.append(
      item('#/notifications', 'Notifications', 'bell', r === 'notifications', me.unread ? h('span', { class: 'badge', 'aria-label': `${me.unread} unread` }, me.unread > 99 ? '99+' : me.unread) : null),
      item('#/u/' + me.username, 'My Profile', 'user', r === 'profile' && state.route.name_arg?.toLowerCase() === me.username.toLowerCase()),
      item('#/settings', 'Edit Profile', 'settings', r === 'settings'),
    );
  }
}

function renderBanner() {
  const b = clear($('#banner'));
  if (state.me || !['home', 'popular'].includes(state.route.name)) return;
  const faces = (state.sidebar?.newest || []).slice(0, 6);
  b.append(h('section', { class: 'hero', 'aria-label': 'Welcome' },
    h('div', { style: { position: 'relative', zIndex: 1 } },
      h('h1', null, 'Meet your people.'),
      h('p', null, 'Make a profile, post what’s on your mind, follow friends, and like or repost the good stuff. Free, forever.'),
      faces.length ? h('div', { class: 'hero-faces' }, faces.map((u) => avatar(u, 34))) : null,
    ),
    h('div', { class: 'actions' },
      h('a', { href: '#/signup', class: 'btn btn-light' }, 'Create your profile'),
      h('a', { href: '#/login', class: 'btn btn-ghost-light' }, 'Log in'),
    ),
  ));
}

function personRow(u, sub) {
  return h('a', { class: 'person', href: '#/u/' + u.username },
    avatar(u, 36, { online: true }),
    h('span', { class: 'person-text' }, h('span', { class: 'person-name' }, u.display_name), h('span', { class: 'person-sub' }, sub ?? '@' + u.username)));
}
function spotlight(title, ic, u) {
  if (!u) return null;
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h3', null, title), icon(ic, 16)),
    h('a', { class: 'spotlight', href: '#/u/' + u.username, style: { display: 'block' } },
      avatar(u, 84, { online: true, square: true }),
      h('span', { class: 'person-name' }, u.display_name),
      h('span', { class: 'person-sub' }, u.mood ? `“${u.mood}”` : '@' + u.username)));
}

function renderLeft() {
  const col = clear($('#colLeft'));
  const s = state.sidebar || {};
  const r = state.route.name;
  const link = (href, label, ic, active) => h('li', null, h('a', { href, 'aria-current': active ? 'page' : null }, icon(ic), label));
  col.append(h('nav', { class: 'panel', 'aria-label': 'Sections' }, h('ul', { class: 'navlist' },
    link('#/', 'Home feed', 'home', r === 'home'),
    link('#/popular', 'Popular this week', 'flame', r === 'popular'),
    link('#/members', 'Who’s here', 'users', r === 'members'),
    state.me ? link('#/notifications', 'Notifications', 'bell', r === 'notifications') : null,
    state.me ? link('#/settings', 'Customize profile', 'settings', r === 'settings') : link('#/signup', 'Join free', 'userplus', r === 'signup'),
  )));
  col.append(spotlight('Random member', 'sparkles', s.random) || '');
  if (s.newest?.length) col.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h3', null, 'New members'), h('a', { href: '#/members' }, 'All')),
    h('div', { class: 'panel-body' }, s.newest.map((u) => personRow(u)))));
  col.append(spotlight('Member of the day', 'star', s.motd) || '');
}

function renderRight() {
  const col = clear($('#colRight'));
  const s = state.sidebar || {};
  const me = state.me;
  if (!me && !['login', 'signup'].includes(state.route.name)) col.append(loginPanel());
  else col.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-body' },
      h('a', { class: 'person', href: '#/u/' + me.username }, avatar(me, 48), h('span', { class: 'person-text' }, h('span', { class: 'person-name' }, me.display_name), h('span', { class: 'person-sub' }, '@' + me.username))),
      me.mood ? h('p', { class: 'small muted', style: { margin: '6px 0 0', fontStyle: 'italic' } }, `“${me.mood}”`) : null),
    h('div', { class: 'stats', style: { borderTop: '1px solid var(--border)' } },
      h('div', null, h('b', null, fmt(me.posts)), h('span', null, 'Posts')),
      h('div', null, h('a', { href: `#/u/${me.username}/followers`, style: { color: 'inherit' } }, h('b', null, fmt(me.followers)), h('span', null, 'Followers'))),
      h('div', null, h('a', { href: `#/u/${me.username}/following`, style: { color: 'inherit' } }, h('b', null, fmt(me.following)), h('span', null, 'Following'))))));

  const online = s.online || [];
  col.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h3', null, 'Online members'), h('span', { class: 'pill online' }, String(s.stats?.online ?? 0))),
    h('div', { class: 'panel-body' }, online.length
      ? h('div', { class: 'grid-faces' }, online.map((u) => h('a', { href: '#/u/' + u.username, title: u.display_name, 'aria-label': u.display_name }, avatar(u, 56))))
      : h('p', { class: 'muted small', style: { margin: 0 } }, 'Nobody right now — be the first.')),
    h('div', { class: 'panel-body', style: { paddingTop: 0 } }, h('a', { href: '#/members?sort=online', class: 'small' }, 'Find more people →'))));

  if (s.trending?.length) col.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h3', null, 'Trending tags'), icon('hash', 16)),
    h('ul', { class: 'taglist' }, s.trending.map((t) => h('li', null, h('a', { href: '#/tag/' + t.tag }, '#' + t.tag, h('span', null, `${t.count} post${t.count === 1 ? '' : 's'}`)))))));

  if (s.stats) {
    col.append(h('section', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h3', null, 'Community')),
      h('div', { class: 'stats' },
        h('div', null, h('b', null, fmt(s.stats.members)), h('span', null, 'Members')),
        h('div', null, h('b', null, fmt(s.stats.posts)), h('span', null, 'Posts')),
        h('div', null, h('b', null, fmt(s.stats.online)), h('span', null, 'Online')))));
    $('#footStats').textContent = `${s.stats.members} members · ${s.stats.posts} posts`;
  }
}

function loginPanel() {
  const err = h('p', { class: 'form-error', role: 'alert' });
  const form = h('form', { class: 'panel-body', novalidate: true },
    h('div', { class: 'field' }, h('label', { for: 'lp-user' }, 'Username'), h('input', { class: 'input', id: 'lp-user', name: 'username', autocomplete: 'username', required: true })),
    h('div', { class: 'field' }, h('label', { for: 'lp-pass' }, 'Password'), h('input', { class: 'input', id: 'lp-pass', name: 'password', type: 'password', autocomplete: 'current-password', required: true })),
    err,
    h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, 'Log in'),
    h('p', { class: 'small muted', style: { margin: '12px 0 0', textAlign: 'center' } }, 'New here? ', h('a', { href: '#/signup' }, 'Make a free profile')));
  form.addEventListener('submit', (e) => doLogin(e, form, err));
  return h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, 'Member login')), form);
}

async function doLogin(e, form, err) {
  e.preventDefault();
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true; err.textContent = '';
  try {
    await api('/api/login', { method: 'POST', body: { username: form.username.value, password: form.password.value } });
    await Promise.all([loadMe(), loadSidebar()]);
    toast(`Welcome back, ${state.me.display_name}!`);
    if (['login', 'signup'].includes(state.route.name)) location.hash = '#/'; else render();
  } catch (x) { err.textContent = x.message; btn.disabled = false; }
}

async function logout() {
  await api('/api/logout', { method: 'POST' }).catch(() => {});
  state.me = null;
  toast('Logged out. See you soon!');
  location.hash = '#/';
  render();
}

// ---------- composer ----------
function composer({ placeholder = "What's happening?", reply_to = null, quote = null, onPosted, autofocus = false } = {}) {
  const me = state.me;
  let image = null;
  const ta = h('textarea', { placeholder, 'aria-label': placeholder, maxlength: MAX_POST + 50, rows: 2 });
  const count = h('span', { class: 'count', 'aria-live': 'polite' }, String(MAX_POST));
  const preview = h('div');
  const submit = h('button', { class: 'btn btn-primary btn-sm', type: 'submit', disabled: true }, reply_to ? 'Reply' : quote ? 'Quote' : 'Post');
  const update = () => {
    const left = MAX_POST - ta.value.length;
    count.textContent = String(left);
    count.classList.toggle('over', left < 0);
    submit.disabled = left < 0 || (!ta.value.trim() && !image);
    ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 320) + 'px';
  };
  ta.addEventListener('input', update);
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !submit.disabled) form.requestSubmit(); });
  const attach = async () => {
    const f = await pickFile(); if (!f) return;
    try {
      image = await prepareImage(f, 1600, 1.4e6);
      clear(preview).append(h('div', { class: 'preview-img' }, h('img', { src: image, alt: 'Attached image preview' }),
        h('button', { type: 'button', 'aria-label': 'Remove image', onclick: () => { image = null; clear(preview); update(); } }, icon('x', 16))));
      update();
    } catch (x) { toast(x.message, true); }
  };
  const form = h('form', { class: 'composer' },
    avatar(me, 40),
    h('div', { class: 'composer-main' }, ta, preview,
      quote ? h('div', { class: 'quote' }, postHead(quote), quote.body ? h('div', { class: 'post-body' }, rich(quote.body)) : null) : null,
      h('div', { class: 'composer-bar' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Add a picture', title: 'Add a picture', onclick: attach }, icon('image', 20)),
        count, submit)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    try {
      const { post } = await api('/api/posts', { method: 'POST', body: { body: ta.value, image, reply_to: reply_to?.id, quote_of: quote?.id } });
      ta.value = ''; image = null; clear(preview); update();
      if (state.me) state.me.posts += reply_to ? 0 : 1;
      onPosted?.(post);
    } catch (x) { toast(x.message, true); update(); }
  });
  if (autofocus) setTimeout(() => ta.focus(), 30);
  return form;
}

function openModal(title, content) {
  const m = $('#modal');
  clear(m).append(
    h('div', { class: 'panel-head' }, h('h2', null, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => m.close() }, icon('x'))),
    content);
  m.showModal();
  m.onclick = (e) => { if (e.target === m) m.close(); };
}

// ---------- posts ----------
function postHead(p) {
  const a = p.author;
  return h('div', { class: 'post-head' },
    h('a', { class: 'name', href: '#/u/' + a.username, onclick: (e) => e.stopPropagation() }, a.display_name),
    h('span', { class: 'handle' }, '@' + a.username),
    h('span', { class: 'handle', 'aria-hidden': 'true' }, '·'),
    h('a', { class: 'time', href: '#/p/' + p.id, title: fullDate(p.created_at), onclick: (e) => e.stopPropagation() }, h('time', { datetime: new Date(p.created_at).toISOString() }, timeAgo(p.created_at))));
}

function postCard(p, opts = {}) {
  // Plain repost: show who reposted, then the original with live actions.
  if (p.is_repost) {
    if (!p.original) return null;
    const card = postCard(p.original, opts);
    card.prepend(h('div', { class: 'post-context', style: { position: 'absolute', top: '8px', left: '14px', margin: 0 } },
      icon('repeat'), h('a', { href: '#/u/' + p.author.username, onclick: (e) => e.stopPropagation() }, p.mine ? 'You reposted' : `${p.author.display_name} reposted`)));
    card.style.paddingTop = '34px';
    return card;
  }
  const like = h('button', { type: 'button', class: 'act like' + (p.liked ? ' on' : ''), 'aria-pressed': String(p.liked), 'aria-label': `Like (${p.likes})` }, icon('heart'), h('span', null, p.likes ? fmt(p.likes) : ''));
  const repost = h('button', { type: 'button', class: 'act repost' + (p.reposted ? ' on' : ''), 'aria-pressed': String(p.reposted), 'aria-label': `Repost (${p.reposts})` }, icon('repeat'), h('span', null, p.reposts ? fmt(p.reposts) : ''));
  const reply = h('button', { type: 'button', class: 'act', 'aria-label': `Reply (${p.replies})` }, icon('message'), h('span', null, p.replies ? fmt(p.replies) : ''));
  const quoteBtn = h('button', { type: 'button', class: 'act', 'aria-label': 'Quote post', title: 'Quote' }, icon('quote'));

  like.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!requireLogin('like posts')) return;
    try {
      const r = await api(`/api/posts/${p.id}/like`, { method: 'POST' });
      p.liked = r.liked; p.likes = r.likes;
      like.classList.toggle('on', r.liked); like.setAttribute('aria-pressed', String(r.liked));
      like.lastChild.textContent = r.likes ? fmt(r.likes) : '';
    } catch (x) { toast(x.message, true); }
  });
  repost.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!requireLogin('repost')) return;
    try {
      const r = await api(`/api/posts/${p.id}/repost`, { method: 'POST' });
      p.reposted = r.reposted; p.reposts = r.reposts;
      repost.classList.toggle('on', r.reposted); repost.setAttribute('aria-pressed', String(r.reposted));
      repost.lastChild.textContent = r.reposts ? fmt(r.reposts) : '';
      toast(r.reposted ? 'Reposted to your followers' : 'Repost removed');
    } catch (x) { toast(x.message, true); }
  });
  reply.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!requireLogin('reply')) return;
    openModal('Reply', h('div', null,
      h('div', { class: 'post focus', style: { borderBottom: '1px solid var(--border)' } }, avatar(p.author, 40), h('div', { class: 'post-main' }, postHead(p), p.body ? h('div', { class: 'post-body' }, rich(p.body)) : null)),
      composer({ placeholder: `Reply to @${p.author.username}`, reply_to: p, autofocus: true, onPosted: () => {
        $('#modal').close(); toast('Reply posted');
        p.replies++; reply.lastChild.textContent = fmt(p.replies);
      } })));
  });
  quoteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!requireLogin('quote posts')) return;
    openModal('Quote post', composer({ placeholder: 'Add your thoughts', quote: p, autofocus: true, onPosted: () => {
      $('#modal').close(); toast('Quote posted');
      p.reposts++; repost.lastChild.textContent = fmt(p.reposts);
    } }));
  });

  const actions = h('div', { class: 'post-actions' }, reply, repost, quoteBtn, like);
  if (p.mine) {
    actions.append(h('button', { type: 'button', class: 'act del', 'aria-label': 'Delete post', title: 'Delete', onclick: async (e) => {
      e.stopPropagation();
      if (!confirm('Delete this post? This cannot be undone.')) return;
      try { await api('/api/posts/' + p.id, { method: 'DELETE' }); card.remove(); toast('Post deleted'); if (opts.onDelete) opts.onDelete(); }
      catch (x) { toast(x.message, true); }
    } }, icon('trash')));
  }

  const card = h('article', { class: 'post' + (opts.focus ? ' focus' : ''), 'aria-label': `Post by ${p.author.display_name}` },
    h('a', { href: '#/u/' + p.author.username, onclick: (e) => e.stopPropagation(), 'aria-label': p.author.display_name, tabindex: '-1' }, avatar(p.author, 44)),
    h('div', { class: 'post-main' },
      postHead(p),
      p.reply_to && p.reply_to_user && !opts.hideReplying ? h('div', { class: 'replying' }, 'Replying to ', h('a', { href: '#/p/' + p.reply_to, onclick: (e) => e.stopPropagation() }, '@' + p.reply_to_user)) : null,
      p.body ? h('div', { class: 'post-body' }, rich(p.body)) : null,
      p.image ? h('div', { class: 'post-image' }, h('img', { src: p.image, alt: 'Image attached to post', loading: 'lazy' })) : null,
      p.original ? quoteCard(p.original) : (p.original === null && !p.is_repost && 'original' in p ? h('div', { class: 'quote muted small' }, 'This post was deleted.') : null),
      actions));
  if (!opts.focus) card.addEventListener('click', (e) => {
    if (e.target.closest('a,button') || getSelection().toString()) return;
    location.hash = '#/p/' + p.id;
  });
  return card;
}

function quoteCard(o) {
  const el = h('div', { class: 'quote', role: 'link', tabindex: '0', 'aria-label': `Quoted post by ${o.author.display_name}` },
    h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, avatar(o.author, 20), postHead(o)),
    o.body ? h('div', { class: 'post-body' }, rich(o.body)) : null,
    o.image ? h('div', { class: 'post-image' }, h('img', { src: o.image, alt: 'Image attached to quoted post', loading: 'lazy' })) : null);
  const go = (e) => { if (e.target.closest('a')) return; e.stopPropagation(); location.hash = '#/p/' + o.id; };
  el.addEventListener('click', go);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(e); });
  return el;
}

// A paginated list of posts. loader(before) -> { items, next }
function feedList(loader, emptyMsg) {
  const list = h('div', { class: 'feed' }, h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' }));
  const more = h('div', { class: 'loadmore' });
  const wrap = h('div', null, list, more);
  let first = true;
  const load = async (before) => {
    try {
      const { items, next } = await loader(before);
      if (first) { clear(list); first = false; }
      for (const p of items) { const c = postCard(p); if (c) list.append(c); }
      if (!list.children.length) list.append(h('div', { class: 'empty' }, h('h3', null, emptyMsg[0]), h('p', null, emptyMsg[1])));
      clear(more);
      if (next) more.append(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: (e) => { e.target.disabled = true; load(next); } }, 'Load more'));
    } catch (x) { clear(list).append(h('div', { class: 'empty' }, h('h3', null, 'Couldn’t load posts'), h('p', null, x.message))); }
  };
  load(0);
  wrap.addPost = (p) => { list.querySelector('.empty')?.remove(); const c = postCard(p); if (c) list.prepend(c); };
  return wrap;
}

// ---------- views ----------
function shoutboxPanel() {
  const row = h('div', { class: 'shoutbox', 'aria-live': 'polite' }, h('span', { class: 'muted small' }, 'Loading shouts…'));
  const load = async () => {
    try {
      const { items } = await api('/api/shouts');
      clear(row);
      if (!items.length) row.append(h('span', { class: 'muted small' }, 'No shouts yet. Say hi to everyone!'));
      for (const s of items) row.append(h('div', { class: 'shout' },
        h('a', { href: '#/u/' + s.author.username, 'aria-label': s.author.display_name }, avatar(s.author, 40, { square: true })),
        h('div', { class: 'shout-body' }, h('a', { class: 'who', href: '#/u/' + s.author.username }, s.author.display_name), ' ', h('span', { class: 'muted' }, timeAgo(s.created_at)), h('p', null, rich(s.body)))));
    } catch { clear(row).append(h('span', { class: 'muted small' }, 'Shoutbox unavailable.')); }
  };
  load();
  let form = null;
  if (state.me) {
    const inp = h('input', { class: 'input', maxlength: 200, placeholder: 'Shout something to everyone…', 'aria-label': 'Shout message' });
    form = h('form', { class: 'shout-form' }, inp, h('button', { class: 'btn btn-primary btn-sm', type: 'submit', 'aria-label': 'Send shout' }, icon('send', 16), 'Shout'));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!inp.value.trim()) return;
      try { await api('/api/shouts', { method: 'POST', body: { body: inp.value } }); inp.value = ''; load(); }
      catch (x) { toast(x.message, true); }
    });
  }
  return h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', null, 'Shoutbox'), icon('megaphone', 16)), row, form);
}

function viewHome(main, tab) {
  if (!state.me && tab === 'following') tab = 'all';
  main.append(shoutboxPanel());
  let feed;
  if (state.me) main.append(h('section', { class: 'panel', 'aria-label': 'New post' }, composer({ onPosted: (p) => { feed?.addPost(p); toast('Posted!'); loadSidebar().then(renderRight); } })));
  const tabs = [['all', 'Everyone'], ...(state.me ? [['following', 'Following']] : []), ['popular', 'Popular']];
  feed = feedList((before) => api(`/api/feed?tab=${tab}&before=${before}`),
    tab === 'following' ? ['Your feed is quiet', 'Follow people from the Members page to see their posts here.'] : ['No posts yet', 'Be the first to say something!']);
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, label]) =>
      h('a', { role: 'tab', href: k === 'popular' ? '#/popular' : k === 'following' ? '#/following' : '#/', 'aria-selected': String(k === tab) }, label))),
    feed));
}

async function viewProfile(main, name, tab = 'posts') {
  const { user: u } = await api('/api/users/' + encodeURIComponent(name));
  document.title = `${u.display_name} (@${u.username}) · ${SITE}`;
  const followBtn = !u.is_me && h('button', { type: 'button', class: 'btn ' + (u.is_following ? 'btn-ghost' : 'btn-primary'), onclick: async () => {
    if (!requireLogin('follow people')) return;
    try {
      const r = await api(`/api/users/${u.username}/follow`, { method: 'POST' });
      u.is_following = r.following; u.followers += r.following ? 1 : -1;
      followBtn.textContent = r.following ? 'Following' : 'Follow';
      followBtn.className = 'btn ' + (r.following ? 'btn-ghost' : 'btn-primary');
      $('#followerCount').textContent = fmt(u.followers);
      if (state.me) { state.me.following += r.following ? 1 : -1; renderRight(); }
    } catch (x) { toast(x.message, true); }
  } }, u.is_following ? 'Following' : 'Follow');

  const banner = h('div', { class: 'profile-banner' });
  banner.style.backgroundImage = u.banner ? `url("${u.banner}")` : `linear-gradient(120deg, ${u.accent}, #1e1b4b)`;
  main.append(h('section', { class: 'panel' },
    banner,
    h('div', { class: 'profile-top' },
      avatar(u, 112),
      h('div', { class: 'profile-actions' }, u.is_me ? h('a', { class: 'btn btn-ghost', href: '#/settings' }, 'Edit profile') : followBtn),
      h('h1', { class: 'profile-name' }, u.display_name),
      h('div', { class: 'profile-handle' }, '@' + u.username,
        u.online ? h('span', { class: 'pill online' }, 'Online now') : null,
        u.follows_you ? h('span', { class: 'pill' }, 'Follows you') : null),
      u.mood ? h('p', { class: 'profile-mood' }, `Mood: ${u.mood}`) : null,
      u.bio ? h('p', { class: 'profile-bio' }, rich(u.bio)) : null,
      h('div', { class: 'profile-meta' },
        u.location ? h('span', null, icon('pin', 16), u.location) : null,
        u.website ? h('span', null, icon('link', 16), h('a', { href: u.website, target: '_blank', rel: 'noopener noreferrer nofollow ugc' }, u.website.replace(/^https?:\/\//, ''))) : null,
        h('span', null, icon('calendar', 16), 'Joined ' + new Date(u.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))),
      h('div', { class: 'profile-counts' },
        h('a', { href: `#/u/${u.username}/following` }, h('b', null, fmt(u.following)), ' Following'),
        h('a', { href: `#/u/${u.username}/followers` }, h('b', { id: 'followerCount' }, fmt(u.followers)), ' Followers'),
        h('span', null, h('b', null, fmt(u.posts)), ' Posts'),
        h('span', null, h('b', null, fmt(u.likes_received)), ' Likes received')))));

  const tabs = [['posts', 'Posts'], ['replies', 'Replies'], ['media', 'Media'], ['likes', 'Likes']];
  const loader = tab === 'likes' ? (b) => api(`/api/users/${u.username}/likes?before=${b}`) : (b) => api(`/api/users/${u.username}/posts?tab=${tab}&before=${b}`);
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, label]) => h('a', { role: 'tab', href: `#/u/${u.username}${k === 'posts' ? '' : '/' + k}`, 'aria-selected': String(k === tab) }, label))),
    feedList(loader, [u.is_me ? 'Nothing here yet' : `@${u.username} hasn’t posted here yet`, u.is_me && tab === 'posts' ? 'Share your first post from the home page.' : 'Check back later.'])));
}

async function viewFollowList(main, name, list) {
  const [{ user: u }, { items }] = await Promise.all([api('/api/users/' + encodeURIComponent(name)), api(`/api/users/${encodeURIComponent(name)}/${list}`)]);
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', null, `${u.display_name} · ${list === 'followers' ? 'Followers' : 'Following'}`), h('a', { href: '#/u/' + u.username }, 'Back to profile')),
    h('div', { class: 'panel-body' }, items.length ? items.map((p) => personRow(p, p.mood || '@' + p.username))
      : h('p', { class: 'muted' }, list === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'))));
}

async function viewPost(main, id) {
  const { post, ancestors, replies } = await api('/api/posts/' + id);
  document.title = `${post.author.display_name}: “${(post.body || 'Picture').slice(0, 40)}” · ${SITE}`;
  const replyList = h('div', { class: 'feed' });
  const renderReplies = () => {
    clear(replyList);
    if (!replies.length) replyList.append(h('div', { class: 'empty' }, h('p', null, 'No replies yet. Start the conversation.')));
    for (const r of replies) replyList.append(postCard(r, { hideReplying: true }));
  };
  renderReplies();
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => history.length > 1 ? history.back() : (location.hash = '#/') }, icon('back', 16), 'Back'), h('h2', null, 'Post')),
    ancestors.length ? h('div', { class: 'feed' }, ancestors.map((a) => postCard(a))) : null,
    postCard(post, { focus: true, onDelete: () => (location.hash = '#/') }),
    state.me ? h('div', { style: { borderTop: '1px solid var(--border)' } }, composer({ placeholder: `Reply to @${post.author.username}`, reply_to: post, onPosted: (r) => { replies.push(r); renderReplies(); toast('Reply posted'); } }))
      : h('div', { class: 'panel-body', style: { borderTop: '1px solid var(--border)' } }, h('a', { href: '#/login' }, 'Log in'), ' to reply.')),
  h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h3', null, `Replies (${replies.length})`)), replyList));
}

function viewTag(main, tag) {
  document.title = `#${tag} · ${SITE}`;
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', null, '#' + tag), icon('hash', 16)),
    feedList(() => api('/api/tags/' + encodeURIComponent(tag)), ['No posts with this tag', `Post something with #${tag} to start it.`])));
}

function viewMembers(main, params) {
  let page = 0;
  const sort = params.get('sort') === 'online' ? 'online' : 'new';
  const term = params.get('q') || '';
  const grid = h('div', { class: 'member-grid' });
  const more = h('div', { class: 'loadmore' });
  const load = async () => {
    const { items, more: hasMore } = await api(`/api/users?q=${encodeURIComponent(term)}&sort=${sort}&page=${page}`);
    if (!items.length && page === 0) grid.append(h('p', { class: 'muted' }, term ? `No members match “${term}”.` : 'No members yet.'));
    for (const u of items) grid.append(h('a', { class: 'member-card', href: '#/u/' + u.username }, avatar(u, 72, { online: true }),
      h('span', { class: 'person-name' }, u.display_name), h('span', { class: 'person-sub' }, u.mood ? `“${u.mood}”` : '@' + u.username)));
    clear(more);
    if (hasMore) more.append(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { page++; load(); } }, 'Load more'));
  };
  const search = h('input', { class: 'input', type: 'search', value: term, placeholder: 'Search by name or username', 'aria-label': 'Search members' });
  const form = h('form', { class: 'panel-body', style: { display: 'flex', gap: '8px' } }, search, h('button', { class: 'btn btn-primary', type: 'submit' }, 'Search'));
  form.addEventListener('submit', (e) => { e.preventDefault(); location.hash = `#/members?q=${encodeURIComponent(search.value.trim())}&sort=${sort}`; });
  const qs = (s) => `#/members?${term ? 'q=' + encodeURIComponent(term) + '&' : ''}sort=${s}`;
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', null, term ? `Members matching “${term}”` : 'Members'), icon('users', 16)),
    form,
    h('div', { class: 'tabs', role: 'tablist' },
      h('a', { role: 'tab', href: qs('new'), 'aria-selected': String(sort === 'new') }, 'Newest'),
      h('a', { role: 'tab', href: qs('online'), 'aria-selected': String(sort === 'online') }, 'Recently active')),
    grid, more));
  load().catch((x) => grid.append(h('p', { class: 'muted' }, x.message)));
}

async function viewNotifications(main) {
  if (!requireLogin('see notifications')) return;
  const { items } = await api('/api/notifications');
  const text = { like: 'liked your post', repost: 'reposted your post', quote: 'quoted your post', reply: 'replied to you', mention: 'mentioned you', follow: 'started following you' };
  const ic = { like: 'heart', repost: 'repeat', quote: 'quote', reply: 'message', mention: 'at', follow: 'userplus' };
  main.append(h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', null, 'Notifications'), icon('bell', 16)),
    items.length ? items.map((n) => h('div', { class: 'notif' + (n.read ? '' : ' unread') },
      h('span', { class: 'kind ' + n.type }, icon(ic[n.type], 16)),
      h('a', { href: '#/u/' + n.actor.username }, avatar(n.actor, 36)),
      h('div', { style: { minWidth: 0 } },
        h('p', null, h('a', { href: '#/u/' + n.actor.username, style: { color: 'var(--text)', fontWeight: 700 } }, n.actor.display_name), ' ', text[n.type] || n.type, ' ', h('span', { class: 'muted small' }, timeAgo(n.created_at))),
        n.post_id && n.post_body != null ? h('a', { class: 'snippet', href: '#/p/' + n.post_id, style: { display: 'block' } }, (n.post_body || 'View post').slice(0, 140)) : null)))
      : h('div', { class: 'empty' }, h('h3', null, 'All quiet'), h('p', null, 'Likes, reposts, replies and new followers will show up here.'))));
  if (state.me.unread) { await api('/api/notifications/read', { method: 'POST' }).catch(() => {}); state.me.unread = 0; renderHeader(); }
}

function viewAuth(main, mode) {
  if (state.me) { location.hash = '#/'; return; }
  const isSignup = mode === 'signup';
  document.title = `${isSignup ? 'Sign up' : 'Log in'} · ${SITE}`;
  const err = h('p', { class: 'form-error', role: 'alert' });
  const field = (id, label, attrs, hint) => h('div', { class: 'field' }, h('label', { for: id }, label), h('input', { class: 'input', id, name: id, ...attrs }), hint ? h('span', { class: 'hint' }, hint) : null);
  const form = h('form', { class: 'panel-body', novalidate: true },
    isSignup ? field('display_name', 'Display name', { maxlength: 40, autocomplete: 'nickname', placeholder: 'What should people call you?' }) : null,
    field('username', 'Username', { required: true, maxlength: 20, autocomplete: 'username', pattern: '[A-Za-z0-9_]{3,20}' }, isSignup ? '3–20 letters, numbers or underscores. This is your @handle.' : null),
    field('password', 'Password', { type: 'password', required: true, autocomplete: isSignup ? 'new-password' : 'current-password', minlength: isSignup ? 8 : null }, isSignup ? 'At least 8 characters.' : null),
    err,
    h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, isSignup ? 'Create my profile' : 'Log in'),
    h('p', { class: 'small muted', style: { textAlign: 'center', margin: '14px 0 0' } },
      isSignup ? 'Already a member? ' : 'New here? ', h('a', { href: isSignup ? '#/login' : '#/signup' }, isSignup ? 'Log in' : 'Make a free profile')));
  form.addEventListener('submit', async (e) => {
    if (!isSignup) return doLogin(e, form, err);
    e.preventDefault();
    err.textContent = '';
    if (!/^[A-Za-z0-9_]{3,20}$/.test(form.username.value)) { err.textContent = 'Username must be 3–20 letters, numbers or underscores.'; form.username.focus(); return; }
    if (form.password.value.length < 8) { err.textContent = 'Password must be at least 8 characters.'; form.password.focus(); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await api('/api/signup', { method: 'POST', body: { username: form.username.value, password: form.password.value, display_name: form.display_name.value } });
      await Promise.all([loadMe(), loadSidebar()]);
      toast('Welcome to Hangout! Let’s set up your profile.');
      location.hash = '#/settings';
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  });
  main.append(h('section', { class: 'panel auth-card' },
    h('div', { class: 'panel-head' }, h('h2', null, isSignup ? 'Create your free profile' : 'Log in to Hangout')), form));
  setTimeout(() => form.querySelector('input')?.focus(), 30);
}

function viewSettings(main) {
  if (!requireLogin('edit your profile')) return;
  const me = state.me;
  document.title = `Edit profile · ${SITE}`;
  let avatarData = me.avatar, bannerData = me.banner;
  const avatarSlot = h('span');
  const bannerPrev = h('div', { class: 'banner-preview' });
  const drawAvatar = () => clear(avatarSlot).append(avatar({ ...me, avatar: avatarData, accent: form?.accent?.value || me.accent }, 72));
  const drawBanner = () => { bannerPrev.style.backgroundImage = bannerData ? `url("${bannerData}")` : `linear-gradient(120deg, ${form?.accent?.value || me.accent}, #1e1b4b)`; };
  const colors = ['#e11d48', '#db2777', '#c026d3', '#7c3aed', '#4f46e5', '#2563eb', '#0891b2', '#059669', '#65a30d', '#d97706', '#ea580c', '#dc2626', '#475569'];
  const err = h('p', { class: 'form-error', role: 'alert' });
  const field = (id, label, el, hint) => h('div', { class: 'field' }, h('label', { for: id }, label), el, hint ? h('span', { class: 'hint' }, hint) : null);
  const form = h('form', { class: 'panel-body', novalidate: true },
    h('div', { class: 'field' }, h('span', { class: 'small', style: { fontWeight: 600, color: 'var(--text-2)' } }, 'Profile picture'),
      h('div', { class: 'upload-row' }, avatarSlot,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: async () => { const f = await pickFile(); if (!f) return; try { avatarData = await prepareImage(f, 400, 380e3); drawAvatar(); } catch (x) { toast(x.message, true); } } }, icon('image', 16), 'Upload'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => { avatarData = null; drawAvatar(); } }, 'Remove'))),
    h('div', { class: 'field' }, h('span', { class: 'small', style: { fontWeight: 600, color: 'var(--text-2)' } }, 'Banner'),
      h('div', { class: 'upload-row' }, bannerPrev,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: async () => { const f = await pickFile(); if (!f) return; try { bannerData = await prepareImage(f, 1500, 850e3); drawBanner(); } catch (x) { toast(x.message, true); } } }, icon('image', 16), 'Upload'),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => { bannerData = null; drawBanner(); } }, 'Remove'))),
    field('display_name', 'Display name', h('input', { class: 'input', id: 'display_name', name: 'display_name', maxlength: 40, value: me.display_name, required: true })),
    field('mood', 'Mood / status', h('input', { class: 'input', id: 'mood', name: 'mood', maxlength: 60, value: me.mood, placeholder: 'e.g. vibing to old playlists' }), 'Shows on your profile and member cards.'),
    field('bio', 'About me', h('textarea', { class: 'input', id: 'bio', name: 'bio', maxlength: 300, rows: 4, value: me.bio, placeholder: 'Tell people about yourself. #tags and @mentions work.' })),
    field('location', 'Location', h('input', { class: 'input', id: 'location', name: 'location', maxlength: 40, value: me.location })),
    field('website', 'Website', h('input', { class: 'input', id: 'website', name: 'website', maxlength: 100, type: 'url', value: me.website, placeholder: 'https://' })),
    h('fieldset', { class: 'field', style: { border: 0, padding: 0, margin: '0 0 12px' } }, h('legend', { class: 'small', style: { fontWeight: 600, color: 'var(--text-2)', marginBottom: '6px' } }, 'Profile colour'),
      h('div', { class: 'swatches' }, colors.map((c) => h('label', { style: { background: c }, title: c },
        h('input', { type: 'radio', name: 'accent', value: c, checked: c === me.accent, 'aria-label': 'Colour ' + c, onchange: () => { drawAvatar(); drawBanner(); } }))))),
    err,
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn btn-primary', type: 'submit' }, 'Save profile'),
      h('a', { class: 'btn btn-ghost', href: '#/u/' + me.username }, 'View my profile')));
  drawAvatar(); drawBanner();
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await api('/api/me', { method: 'PATCH', body: {
        display_name: form.display_name.value, mood: form.mood.value, bio: form.bio.value, location: form.location.value,
        website: form.website.value.trim(), accent: form.accent.value || me.accent, avatar: avatarData, banner: bannerData } });
      await Promise.all([loadMe(), loadSidebar()]);
      toast('Profile saved');
      location.hash = '#/u/' + state.me.username;
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  });

  const perr = h('p', { class: 'form-error', role: 'alert' });
  const pform = h('form', { class: 'panel-body', novalidate: true },
    field('current', 'Current password', h('input', { class: 'input', id: 'current', name: 'current', type: 'password', autocomplete: 'current-password' })),
    field('next', 'New password', h('input', { class: 'input', id: 'next', name: 'next', type: 'password', autocomplete: 'new-password' }), 'At least 8 characters.'),
    perr, h('button', { class: 'btn btn-ghost', type: 'submit' }, 'Change password'));
  pform.addEventListener('submit', async (e) => {
    e.preventDefault(); perr.textContent = '';
    try { await api('/api/me/password', { method: 'POST', body: { current: pform.current.value, next: pform.next.value } }); pform.reset(); toast('Password changed'); }
    catch (x) { perr.textContent = x.message; }
  });

  main.append(
    h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', null, 'Customize your profile')), form),
    h('section', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', null, 'Password')), pform));
}

// ---------- router ----------
function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(qs);
  const [a, b, c] = parts;
  if (!a) return { name: 'home', tab: 'all' };
  if (a === 'following') return { name: 'home', tab: 'following' };
  if (a === 'popular') return { name: 'popular', tab: 'popular' };
  if (a === 'u' && b) return c === 'followers' || c === 'following' ? { name: 'follows', name_arg: b, list: c } : { name: 'profile', name_arg: b, tab: c || 'posts' };
  if (a === 'p' && b) return { name: 'post', id: b };
  if (a === 'tag' && b) return { name: 'tag', tag: b };
  if (a === 'members') return { name: 'members', params };
  if (['notifications', 'settings', 'login', 'signup'].includes(a)) return { name: a };
  return { name: 'notfound' };
}

let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  state.route = parseRoute();
  document.title = `${SITE} — your people, your page`;
  renderHeader(); renderBanner(); renderLeft(); renderRight();
  const main = clear($('#main'));
  const r = state.route;
  try {
    switch (r.name) {
      case 'home': viewHome(main, r.tab); break;
      case 'popular': viewHome(main, 'popular'); break;
      case 'profile': await viewProfile(main, r.name_arg, r.tab); break;
      case 'follows': await viewFollowList(main, r.name_arg, r.list); break;
      case 'post': await viewPost(main, r.id); break;
      case 'tag': viewTag(main, r.tag); break;
      case 'members': viewMembers(main, r.params); break;
      case 'notifications': await viewNotifications(main); break;
      case 'settings': viewSettings(main); break;
      case 'login': case 'signup': viewAuth(main, r.name); break;
      default: main.append(h('section', { class: 'panel' }, h('div', { class: 'empty' }, h('h3', null, 'Page not found'), h('a', { href: '#/' }, 'Go home'))));
    }
  } catch (x) {
    if (seq !== renderSeq) return;
    clear(main).append(h('section', { class: 'panel' }, h('div', { class: 'empty' }, h('h3', null, x.status === 404 ? 'Not found' : 'Something went wrong'), h('p', null, x.message), h('a', { href: '#/' }, 'Go home'))));
  }
}

window.addEventListener('hashchange', () => { if ($('#modal').open) $('#modal').close(); window.scrollTo(0, 0); render(); });
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#searchInput').value.trim();
  location.hash = v.startsWith('#') && v.length > 1 ? '#/tag/' + encodeURIComponent(v.slice(1).toLowerCase()) : '#/members?q=' + encodeURIComponent(v);
});
document.querySelectorAll('[data-icon]').forEach((el) => el.append(icon(el.dataset.icon, 16)));

// Keep online list and notification badge fresh.
setInterval(async () => {
  if (document.hidden) return;
  const hadUnread = state.me?.unread;
  await Promise.all([loadMe(), loadSidebar()]);
  renderRight(); renderLeft();
  if (state.me?.unread !== hadUnread) renderHeader();
}, 45000);

(async () => {
  await Promise.all([loadMe(), loadSidebar()]);
  render();
})();
