// Hangout — a zero-dependency community social network.
// Runs on Node 22.13+ using the built-in SQLite driver. Start with: node server.js
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'hangout.db');
const PUBLIC = path.join(__dirname, 'public');
const ONLINE_WINDOW = 5 * 60 * 1000;
const MAX_BODY = 4 * 1024 * 1024;

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pw_hash TEXT NOT NULL,
  pw_salt TEXT NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  mood TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  avatar TEXT,
  banner TEXT,
  accent TEXT NOT NULL DEFAULT '#e11d48',
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  image TEXT,
  reply_to INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  repost_of INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id, id);
CREATE INDEX IF NOT EXISTS posts_reply ON posts(reply_to);
CREATE INDEX IF NOT EXISTS posts_repost ON posts(repost_of);
CREATE TABLE IF NOT EXISTS likes (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS likes_post ON likes(post_id);
CREATE TABLE IF NOT EXISTS follows (
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);
CREATE TABLE IF NOT EXISTS shouts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS notif_user ON notifications(user_id, id);
`);

// ---------- helpers ----------
const now = () => Date.now();
const q = (sql) => db.prepare(sql);
const USER_COLS = 'u.id AS uid, u.username, u.display_name, u.avatar, u.accent';

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const fail = (status, msg) => { throw new HttpError(status, msg); };

function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function checkPassword(pw, salt, hash) {
  const a = Buffer.from(hashPassword(pw, salt).hash, 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function cleanText(v, max, field) {
  if (v == null) return '';
  if (typeof v !== 'string') fail(400, `${field} must be text`);
  const s = v.replace(/\r\n/g, '\n').trim();
  if (s.length > max) fail(400, `${field} is too long (max ${max} characters)`);
  return s;
}
function cleanImage(v, maxBytes, field) {
  if (v == null || v === '') return null;
  if (typeof v !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v))
    fail(400, `${field} must be a PNG, JPEG, WebP or GIF image`);
  if (v.length > maxBytes * 1.37) fail(400, `${field} is too large`);
  return v;
}

const rate = new Map();
function rateLimit(key, max, windowMs) {
  const t = now();
  const e = rate.get(key);
  if (!e || t - e.start > windowMs) { rate.set(key, { start: t, n: 1 }); return; }
  if (++e.n > max) fail(429, 'Too many attempts. Please wait a few minutes and try again.');
}
setInterval(() => { const t = now(); for (const [k, e] of rate) if (t - e.start > 3600e3) rate.delete(k); }, 600e3).unref();

function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new HttpError(413, 'Upload is too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new HttpError(400, 'Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

// ---------- prepared statements ----------
const st = {
  userByName: q('SELECT * FROM users WHERE username = ?'),
  userById: q('SELECT * FROM users WHERE id = ?'),
  session: q('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'),
  touch: q('UPDATE users SET last_seen = ? WHERE id = ?'),
  post: q(`SELECT p.*, ${USER_COLS} FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?`),
  likeCount: q('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?'),
  repostCount: q('SELECT COUNT(*) AS n FROM posts WHERE repost_of = ?'),
  replyCount: q('SELECT COUNT(*) AS n FROM posts WHERE reply_to = ?'),
  liked: q('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?'),
  myRepost: q("SELECT id FROM posts WHERE user_id = ? AND repost_of = ? AND body = '' AND image IS NULL"),
  isFollowing: q('SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?'),
  notify: q('INSERT INTO notifications (user_id, actor_id, type, post_id, created_at) VALUES (?, ?, ?, ?, ?)'),
};

function notify(userId, actorId, type, postId = null) {
  if (userId === actorId) return;
  st.notify.run(userId, actorId, type, postId, now());
}

function author(r) {
  return { username: r.username, display_name: r.display_name, avatar: r.avatar, accent: r.accent };
}

function postView(r, me, deep = true) {
  const v = {
    id: r.id, body: r.body, image: r.image, created_at: r.created_at,
    reply_to: r.reply_to, author: author(r),
    likes: st.likeCount.get(r.id).n,
    reposts: st.repostCount.get(r.id).n,
    replies: st.replyCount.get(r.id).n,
    liked: !!(me && st.liked.get(me.id, r.id)),
    reposted: !!(me && st.myRepost.get(me.id, r.id)),
    mine: !!(me && me.id === r.user_id),
  };
  if (r.repost_of) {
    v.is_repost = !r.body && !r.image;
    const o = deep ? st.post.get(r.repost_of) : null;
    v.original = o ? postView(o, me, false) : null;
  }
  if (r.reply_to && deep) {
    const parent = st.post.get(r.reply_to);
    v.reply_to_user = parent ? parent.username : null;
  }
  return v;
}

function publicUser(u, me) {
  const counts = q(`SELECT
      (SELECT COUNT(*) FROM follows WHERE followee_id = ?) AS followers,
      (SELECT COUNT(*) FROM follows WHERE follower_id = ?) AS following,
      (SELECT COUNT(*) FROM posts WHERE user_id = ? AND reply_to IS NULL) AS posts,
      (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ?) AS likes_received`
  ).get(u.id, u.id, u.id, u.id);
  return {
    username: u.username, display_name: u.display_name, bio: u.bio, location: u.location,
    mood: u.mood, website: u.website, avatar: u.avatar, banner: u.banner, accent: u.accent,
    created_at: u.created_at, online: now() - u.last_seen < ONLINE_WINDOW, ...counts,
    is_me: !!(me && me.id === u.id),
    is_following: !!(me && st.isFollowing.get(me.id, u.id)),
    follows_you: !!(me && st.isFollowing.get(u.id, me.id)),
  };
}

const cardUser = (u) => ({
  username: u.username, display_name: u.display_name, avatar: u.avatar, accent: u.accent,
  mood: u.mood, online: now() - u.last_seen < ONLINE_WINDOW,
});

function pageOf(rows, me, limit) {
  const items = rows.slice(0, limit).map((r) => postView(r, me));
  return { items, next: rows.length > limit ? rows[limit - 1].id : null };
}

const FEED_SQL = (where) => `SELECT p.*, ${USER_COLS} FROM posts p JOIN users u ON u.id = p.user_id
  WHERE ${where} AND (? = 0 OR p.id < ?) ORDER BY p.id DESC LIMIT ?`;

function extractTags(text) {
  return [...text.matchAll(/(?:^|[^\w&])#(\w{2,30})/g)].map((m) => m[1].toLowerCase());
}
function extractMentions(text) {
  return [...new Set([...text.matchAll(/(?:^|[^\w])@(\w{3,20})/g)].map((m) => m[1].toLowerCase()))];
}

function setSession(res, req, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  q('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, userId, now());
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 60}${secure}`);
}

// ---------- routes ----------
const routes = [];
const route = (method, pattern, handler, opts = {}) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ method, re, keys, handler, ...opts });
};
const needAuth = (me) => { if (!me) fail(401, 'Please log in first'); return me; };
const findUser = (name) => st.userByName.get(name) || fail(404, 'Member not found');
const findPost = (id) => st.post.get(Number(id)) || fail(404, 'Post not found');
const limitOf = (url) => Math.min(Math.max(Number(url.searchParams.get('limit')) || 20, 1), 50);
const beforeOf = (url) => Number(url.searchParams.get('before')) || 0;

route('POST', '/api/signup', ({ body, req, res, ip }) => {
  rateLimit('signup:' + ip, 10, 3600e3);
  const username = cleanText(body.username, 20, 'Username');
  const password = typeof body.password === 'string' ? body.password : '';
  const display = cleanText(body.display_name, 40, 'Display name') || username;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) fail(400, 'Username must be 3–20 letters, numbers or underscores');
  if (password.length < 8) fail(400, 'Password must be at least 8 characters');
  if (password.length > 200) fail(400, 'Password is too long');
  if (st.userByName.get(username)) fail(409, 'That username is taken');
  const { salt, hash } = hashPassword(password);
  const palette = ['#e11d48', '#db2777', '#7c3aed', '#2563eb', '#0891b2', '#059669', '#d97706', '#dc2626'];
  const accent = palette[crypto.randomInt(palette.length)];
  const r = q(`INSERT INTO users (username, pw_hash, pw_salt, display_name, accent, created_at, last_seen)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(username, hash, salt, display, accent, now(), now());
  setSession(res, req, Number(r.lastInsertRowid));
  return { ok: true, username };
});

route('POST', '/api/login', ({ body, req, res, ip }) => {
  rateLimit('login:' + ip, 20, 900e3);
  const u = st.userByName.get(String(body.username || '').trim());
  if (!u || !checkPassword(String(body.password || ''), u.pw_salt, u.pw_hash)) fail(401, 'Wrong username or password');
  setSession(res, req, u.id);
  return { ok: true, username: u.username };
});

route('POST', '/api/logout', ({ req, res }) => {
  const sid = parseCookies(req).sid;
  if (sid) q('DELETE FROM sessions WHERE token = ?').run(sid);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  return { ok: true };
});

route('GET', '/api/me', ({ me }) => {
  if (!me) return { user: null };
  const unread = q('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0').get(me.id).n;
  return { user: { ...publicUser(me, me), unread } };
});

route('PATCH', '/api/me', ({ me, body }) => {
  needAuth(me);
  const f = {
    display_name: body.display_name !== undefined ? cleanText(body.display_name, 40, 'Display name') : me.display_name,
    bio: body.bio !== undefined ? cleanText(body.bio, 300, 'Bio') : me.bio,
    location: body.location !== undefined ? cleanText(body.location, 40, 'Location') : me.location,
    mood: body.mood !== undefined ? cleanText(body.mood, 60, 'Mood') : me.mood,
    website: body.website !== undefined ? cleanText(body.website, 100, 'Website') : me.website,
    accent: body.accent !== undefined ? String(body.accent) : me.accent,
    avatar: body.avatar !== undefined ? cleanImage(body.avatar, 400e3, 'Profile picture') : me.avatar,
    banner: body.banner !== undefined ? cleanImage(body.banner, 900e3, 'Banner') : me.banner,
  };
  if (!f.display_name) fail(400, 'Display name cannot be empty');
  if (!/^#[0-9a-fA-F]{6}$/.test(f.accent)) fail(400, 'Accent must be a hex colour');
  if (f.website && !/^https?:\/\/\S+$/.test(f.website)) fail(400, 'Website must start with http:// or https://');
  q(`UPDATE users SET display_name=?, bio=?, location=?, mood=?, website=?, accent=?, avatar=?, banner=? WHERE id=?`)
    .run(f.display_name, f.bio, f.location, f.mood, f.website, f.accent, f.avatar, f.banner, me.id);
  return { ok: true };
});

route('POST', '/api/me/password', ({ me, body }) => {
  needAuth(me);
  if (!checkPassword(String(body.current || ''), me.pw_salt, me.pw_hash)) fail(400, 'Current password is wrong');
  const pw = String(body.next || '');
  if (pw.length < 8) fail(400, 'New password must be at least 8 characters');
  const { salt, hash } = hashPassword(pw);
  q('UPDATE users SET pw_hash = ?, pw_salt = ? WHERE id = ?').run(hash, salt, me.id);
  return { ok: true };
});

route('GET', '/api/users', ({ url }) => {
  const term = (url.searchParams.get('q') || '').trim();
  const sort = url.searchParams.get('sort') || 'new';
  const page = Math.max(Number(url.searchParams.get('page')) || 0, 0);
  const order = sort === 'online' ? 'last_seen DESC' : 'created_at DESC';
  const rows = q(`SELECT * FROM users WHERE (? = '' OR username LIKE ? OR display_name LIKE ?)
    ORDER BY ${order} LIMIT 31 OFFSET ?`).all(term, `%${term}%`, `%${term}%`, page * 30);
  return { items: rows.slice(0, 30).map(cardUser), more: rows.length > 30 };
});

route('GET', '/api/users/:name', ({ me, params }) => ({ user: publicUser(findUser(params.name), me) }));

route('GET', '/api/users/:name/posts', ({ me, params, url }) => {
  const u = findUser(params.name);
  const tab = url.searchParams.get('tab') || 'posts';
  const where = tab === 'replies' ? 'p.user_id = ? AND p.reply_to IS NOT NULL'
    : tab === 'media' ? 'p.user_id = ? AND p.image IS NOT NULL' : 'p.user_id = ? AND p.reply_to IS NULL';
  const b = beforeOf(url), l = limitOf(url);
  return pageOf(q(FEED_SQL(where)).all(u.id, b, b, l + 1), me, l);
});

route('GET', '/api/users/:name/likes', ({ me, params, url }) => {
  const u = findUser(params.name);
  const b = beforeOf(url), l = limitOf(url);
  const rows = q(`SELECT p.*, ${USER_COLS} FROM likes k JOIN posts p ON p.id = k.post_id JOIN users u ON u.id = p.user_id
    WHERE k.user_id = ? AND (? = 0 OR p.id < ?) ORDER BY p.id DESC LIMIT ?`).all(u.id, b, b, l + 1);
  return pageOf(rows, me, l);
});

route('GET', '/api/users/:name/:list', ({ params }) => {
  if (!['followers', 'following'].includes(params.list)) fail(404, 'Not found');
  const u = findUser(params.name);
  const sql = params.list === 'followers'
    ? 'SELECT u.* FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? ORDER BY f.created_at DESC LIMIT 200'
    : 'SELECT u.* FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? ORDER BY f.created_at DESC LIMIT 200';
  return { items: q(sql).all(u.id).map(cardUser) };
});

route('POST', '/api/users/:name/follow', ({ me, params }) => {
  needAuth(me);
  const u = findUser(params.name);
  if (u.id === me.id) fail(400, "You can't follow yourself");
  if (st.isFollowing.get(me.id, u.id)) {
    q('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?').run(me.id, u.id);
    return { following: false };
  }
  q('INSERT INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)').run(me.id, u.id, now());
  notify(u.id, me.id, 'follow');
  return { following: true };
});

route('GET', '/api/feed', ({ me, url }) => {
  const tab = url.searchParams.get('tab') || 'all';
  const b = beforeOf(url), l = limitOf(url);
  if (tab === 'following') {
    needAuth(me);
    const rows = q(FEED_SQL(`p.reply_to IS NULL AND (p.user_id = ? OR p.user_id IN
      (SELECT followee_id FROM follows WHERE follower_id = ?))`)).all(me.id, me.id, b, b, l + 1);
    return pageOf(rows, me, l);
  }
  if (tab === 'popular') {
    const rows = q(`SELECT p.*, ${USER_COLS},
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) + 2 * (SELECT COUNT(*) FROM posts r WHERE r.repost_of = p.id) AS score
      FROM posts p JOIN users u ON u.id = p.user_id
      WHERE p.reply_to IS NULL AND NOT (p.repost_of IS NOT NULL AND p.body = '' AND p.image IS NULL) AND p.created_at > ?
      ORDER BY score DESC, p.id DESC LIMIT 30`).all(now() - 7 * 864e5);
    return { items: rows.map((r) => postView(r, me)), next: null };
  }
  return pageOf(q(FEED_SQL('p.reply_to IS NULL')).all(b, b, l + 1), me, l);
});

route('GET', '/api/tags/:tag', ({ me, params, url }) => {
  const tag = params.tag.toLowerCase();
  const b = beforeOf(url);
  const rows = q(FEED_SQL('p.body LIKE ?')).all(`%#${tag}%`, b, b, 200);
  const hits = rows.filter((r) => extractTags(r.body).includes(tag)).slice(0, 50);
  return { items: hits.map((r) => postView(r, me)), next: null };
});

route('POST', '/api/posts', ({ me, body, ip }) => {
  needAuth(me);
  rateLimit('post:' + me.id, 30, 60e3);
  const text = cleanText(body.body, 500, 'Post');
  const image = cleanImage(body.image, 1.5e6, 'Image');
  let replyTo = null, quoteOf = null;
  if (body.reply_to) replyTo = findPost(body.reply_to);
  if (body.quote_of) quoteOf = findPost(body.quote_of);
  if (!text && !image) fail(400, 'Write something or add a picture');
  // Quoting a plain repost quotes the original instead.
  if (quoteOf && quoteOf.repost_of && !quoteOf.body && !quoteOf.image) quoteOf = findPost(quoteOf.repost_of);
  if (replyTo && replyTo.repost_of && !replyTo.body && !replyTo.image) replyTo = findPost(replyTo.repost_of);
  const r = q('INSERT INTO posts (user_id, body, image, reply_to, repost_of, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(me.id, text, image, replyTo ? replyTo.id : null, quoteOf ? quoteOf.id : null, now());
  const id = Number(r.lastInsertRowid);
  if (replyTo) notify(replyTo.user_id, me.id, 'reply', id);
  if (quoteOf) notify(quoteOf.user_id, me.id, 'quote', id);
  for (const name of extractMentions(text)) {
    const u = st.userByName.get(name);
    if (u && (!replyTo || u.id !== replyTo.user_id)) notify(u.id, me.id, 'mention', id);
  }
  return { post: postView(st.post.get(id), me) };
});

route('GET', '/api/posts/:id', ({ me, params }) => {
  const p = findPost(params.id);
  const replies = q(`SELECT p.*, ${USER_COLS} FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.reply_to = ? ORDER BY p.id ASC LIMIT 300`).all(p.id);
  const ancestors = [];
  let cur = p;
  while (cur.reply_to && ancestors.length < 10) {
    cur = st.post.get(cur.reply_to);
    if (!cur) break;
    ancestors.unshift(postView(cur, me));
  }
  return { post: postView(p, me), ancestors, replies: replies.map((r) => postView(r, me)) };
});

route('DELETE', '/api/posts/:id', ({ me, params }) => {
  needAuth(me);
  const p = findPost(params.id);
  if (p.user_id !== me.id) fail(403, 'You can only delete your own posts');
  q('DELETE FROM posts WHERE id = ?').run(p.id);
  return { ok: true };
});

route('POST', '/api/posts/:id/like', ({ me, params }) => {
  needAuth(me);
  const p = findPost(params.id);
  if (st.liked.get(me.id, p.id)) q('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(me.id, p.id);
  else {
    q('INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, ?)').run(me.id, p.id, now());
    notify(p.user_id, me.id, 'like', p.id);
  }
  return { liked: !!st.liked.get(me.id, p.id), likes: st.likeCount.get(p.id).n };
});

route('POST', '/api/posts/:id/repost', ({ me, params }) => {
  needAuth(me);
  const p = findPost(params.id);
  const existing = st.myRepost.get(me.id, p.id);
  if (existing) q('DELETE FROM posts WHERE id = ?').run(existing.id);
  else {
    q("INSERT INTO posts (user_id, body, image, repost_of, created_at) VALUES (?, '', NULL, ?, ?)").run(me.id, p.id, now());
    notify(p.user_id, me.id, 'repost', p.id);
  }
  return { reposted: !existing, reposts: st.repostCount.get(p.id).n };
});

route('GET', '/api/shouts', () => ({
  items: q(`SELECT s.id, s.body, s.created_at, ${USER_COLS} FROM shouts s JOIN users u ON u.id = s.user_id
    ORDER BY s.id DESC LIMIT 30`).all().map((r) => ({ id: r.id, body: r.body, created_at: r.created_at, author: author(r) })),
}));

route('POST', '/api/shouts', ({ me, body }) => {
  needAuth(me);
  rateLimit('shout:' + me.id, 10, 60e3);
  const text = cleanText(body.body, 200, 'Shout');
  if (!text) fail(400, 'Shout cannot be empty');
  q('INSERT INTO shouts (user_id, body, created_at) VALUES (?, ?, ?)').run(me.id, text, now());
  return { ok: true };
});

route('GET', '/api/notifications', ({ me }) => {
  needAuth(me);
  const rows = q(`SELECT n.*, ${USER_COLS}, p.body AS post_body FROM notifications n
    JOIN users u ON u.id = n.actor_id LEFT JOIN posts p ON p.id = n.post_id
    WHERE n.user_id = ? ORDER BY n.id DESC LIMIT 60`).all(me.id);
  return {
    items: rows.map((r) => ({ id: r.id, type: r.type, post_id: r.post_id, post_body: r.post_body,
      created_at: r.created_at, read: !!r.read, actor: author(r) })),
  };
});

route('POST', '/api/notifications/read', ({ me }) => {
  needAuth(me);
  q('UPDATE notifications SET read = 1 WHERE user_id = ?').run(me.id);
  return { ok: true };
});

route('GET', '/api/sidebar', () => {
  const t = now();
  const online = q('SELECT * FROM users WHERE last_seen > ? ORDER BY last_seen DESC LIMIT 24').all(t - ONLINE_WINDOW);
  const newest = q('SELECT * FROM users ORDER BY created_at DESC LIMIT 6').all();
  const random = q('SELECT * FROM users ORDER BY RANDOM() LIMIT 1').get();
  const total = q('SELECT COUNT(*) AS n FROM users').get().n;
  let motd = null;
  if (total) {
    const day = Math.floor(t / 864e5);
    const idx = Number(BigInt.asUintN(32, BigInt(day) * 2654435761n) % BigInt(total));
    motd = q('SELECT * FROM users ORDER BY id LIMIT 1 OFFSET ?').get(idx);
  }
  const tagCounts = new Map();
  for (const r of q('SELECT body FROM posts WHERE created_at > ? ORDER BY id DESC LIMIT 1000').all(t - 7 * 864e5))
    for (const tag of new Set(extractTags(r.body))) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
  const trending = [...tagCounts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([tag, count]) => ({ tag, count }));
  return {
    online: online.map(cardUser), newest: newest.map(cardUser),
    random: random ? cardUser(random) : null, motd: motd ? cardUser(motd) : null, trending,
    stats: {
      members: total,
      posts: q('SELECT COUNT(*) AS n FROM posts WHERE NOT (repost_of IS NOT NULL AND body = \'\' AND image IS NULL)').get().n,
      online: q('SELECT COUNT(*) AS n FROM users WHERE last_seen > ?').get(t - ONLINE_WINDOW).n,
    },
  };
});

// ---------- static files ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json' };

function serveStatic(req, res, pathname) {
  let file = path.normalize(path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);

  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    const match = routes.map((r) => ({ r, m: r.method === req.method && url.pathname.match(r.re) })).find((x) => x.m);
    if (!match) fail(404, 'Not found');
    // CSRF guard: state-changing requests must be JSON (browsers can't send that cross-site without CORS).
    if (req.method !== 'GET' && !(req.headers['content-type'] || '').startsWith('application/json'))
      fail(415, 'Expected JSON');
    const params = Object.fromEntries(match.r.keys.map((k, i) => [k, decodeURIComponent(match.m[i + 1])]));
    const sid = parseCookies(req).sid;
    const me = sid ? st.session.get(sid) || null : null;
    if (me && now() - me.last_seen > 30e3) st.touch.run(now(), me.id);
    const body = req.method === 'GET' ? {} : await readBody(req);
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
    send(200, await match.r.handler({ req, res, url, params, me, body, ip }));
  } catch (e) {
    if (e instanceof HttpError) send(e.status, { error: e.message });
    else { console.error(e); send(500, { error: 'Something went wrong on our side' }); }
  }
});

server.listen(PORT, () => console.log(`Hangout is running at http://localhost:${PORT}`));
