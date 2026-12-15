// Asiaras — a community social network.
// Data lives in Turso (set TURSO_DATABASE_URL + TURSO_AUTH_TOKEN) or, locally, in data/hangout.db.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const MAX_BODY = 3 * 1024 * 1024;
const ADMIN_SECRET = process.env.ADMIN_SECRET || '';
const GHOST_NAME = '~masked'; // owner of masked posts whose author deleted their account

let dbUrl = process.env.TURSO_DATABASE_URL;
if (!dbUrl) {
  const file = process.env.DB_PATH || path.join(__dirname, 'data', 'hangout.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  dbUrl = pathToFileURL(file).href;
}
const db = createClient({ url: dbUrl, authToken: process.env.TURSO_AUTH_TOKEN, intMode: 'number' });

// ---------- tiny query layer ----------
const rowsOf = (rs) => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));
const all = async (sql, args = []) => rowsOf(await db.execute({ sql, args }));
const get = async (sql, args = []) => (await all(sql, args))[0];
const run = async (sql, args = []) => {
  const rs = await db.execute({ sql, args });
  return { id: Number(rs.lastInsertRowid ?? 0), changes: rs.rowsAffected };
};
const batch = (stmts) => db.batch(stmts.map(([sql, args = []]) => ({ sql, args })), 'write');
const marks = (arr) => arr.map(() => '?').join(',');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  pw_hash TEXT NOT NULL, pw_salt TEXT NOT NULL, display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '',
  avatar TEXT, avatar_v INTEGER NOT NULL DEFAULT 0, banner TEXT, banner_v INTEGER NOT NULL DEFAULT 0,
  accent TEXT NOT NULL DEFAULT '#e11d48', pinned_post_id INTEGER,
  is_admin INTEGER NOT NULL DEFAULT 0, banned INTEGER NOT NULL DEFAULT 0, mask_banned INTEGER NOT NULL DEFAULT 0, show_online INTEGER NOT NULL DEFAULT 1, recovery_hash TEXT, ask_open INTEGER NOT NULL DEFAULT 1, failed_logins INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER, remember INTEGER NOT NULL DEFAULT 1);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, body TEXT NOT NULL DEFAULT '', image TEXT,
  reply_to INTEGER, repost_of INTEGER, anon INTEGER NOT NULL DEFAULT 0, anon_tag TEXT, anon_owner TEXT, mood TEXT NOT NULL DEFAULT '', image_alt TEXT NOT NULL DEFAULT '',
  edited_at INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS posts_user ON posts(user_id, id);
CREATE INDEX IF NOT EXISTS posts_reply ON posts(reply_to);
CREATE INDEX IF NOT EXISTS posts_repost ON posts(repost_of);
CREATE INDEX IF NOT EXISTS posts_created ON posts(created_at);
CREATE INDEX IF NOT EXISTS posts_mood ON posts(mood, id);
CREATE TABLE IF NOT EXISTS likes (user_id INTEGER NOT NULL, post_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, post_id));
CREATE INDEX IF NOT EXISTS likes_post ON likes(post_id);
CREATE TABLE IF NOT EXISTS bookmarks (user_id INTEGER NOT NULL, post_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, post_id));
CREATE INDEX IF NOT EXISTS bookmarks_post ON bookmarks(post_id);
CREATE TABLE IF NOT EXISTS follows (follower_id INTEGER NOT NULL, followee_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (follower_id, followee_id));
CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee_id);
CREATE TABLE IF NOT EXISTS blocks (blocker_id INTEGER NOT NULL, blocked_id INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (blocker_id, blocked_id));
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, actor_id INTEGER NOT NULL, type TEXT NOT NULL,
  post_id INTEGER, anon INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS notif_user ON notifications(user_id, id);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER NOT NULL, recipient_id INTEGER NOT NULL,
  body TEXT NOT NULL, created_at INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS messages_pair ON messages(sender_id, recipient_id, id);
CREATE INDEX IF NOT EXISTS messages_recipient ON messages(recipient_id, read);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT, reporter_id INTEGER NOT NULL, post_id INTEGER NOT NULL, reason TEXT NOT NULL,
  created_at INTEGER NOT NULL, resolved INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS reports_once ON reports(reporter_id, post_id);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, to_user INTEGER NOT NULL, asker_tag TEXT, asker_owner TEXT, body TEXT NOT NULL,
  answer TEXT, answered_at INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS questions_to ON questions(to_user, id);
CREATE TABLE IF NOT EXISTS rooftop (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, body TEXT NOT NULL, anon INTEGER NOT NULL DEFAULT 0,
  anon_tag TEXT, anon_owner TEXT, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS rooftop_time ON rooftop(created_at);
CREATE TABLE IF NOT EXISTS poll_options (post_id INTEGER NOT NULL, idx INTEGER NOT NULL, text TEXT NOT NULL, PRIMARY KEY (post_id, idx));
CREATE TABLE IF NOT EXISTS poll_votes (post_id INTEGER NOT NULL, user_id INTEGER NOT NULL, idx INTEGER NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
CREATE TABLE IF NOT EXISTS admin_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER NOT NULL, admin_name TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL)`;

// ---------- helpers ----------
const now = () => Date.now();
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
  const s = v.replace(/\r\n/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim();
  if ([...s].length > max) fail(400, `${field} is too long (max ${max} characters)`);
  return s;
}
// Remove embedded metadata (EXIF GPS/camera info, text comments, XMP) from uploaded images.
function stripMeta(buf, type) {
  try {
    if (type === 'jpeg') {
      if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
      const out = [buf.subarray(0, 2)];
      let i = 2;
      while (i + 4 <= buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1];
        if (marker === 0xda) { out.push(buf.subarray(i)); return Buffer.concat(out); }
        const len = buf.readUInt16BE(i + 2);
        const seg = buf.subarray(i, i + 2 + len);
        if (!((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe)) out.push(seg);
        i += 2 + len;
      }
      return null;
    }
    if (type === 'png') {
      const out = [buf.subarray(0, 8)];
      let i = 8;
      while (i + 12 <= buf.length) {
        const len = buf.readUInt32BE(i);
        const t = buf.toString('latin1', i + 4, i + 8);
        const end = i + 12 + len;
        if (!['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(t)) out.push(buf.subarray(i, end));
        i = end;
        if (t === 'IEND') break;
      }
      return Buffer.concat(out);
    }
    if (type === 'webp') {
      if (buf.toString('latin1', 0, 4) !== 'RIFF' || buf.toString('latin1', 8, 12) !== 'WEBP') return null;
      const chunks = [];
      let i = 12;
      while (i + 8 <= buf.length) {
        const t = buf.toString('latin1', i, i + 4);
        const len = buf.readUInt32LE(i + 4);
        const end = i + 8 + len + (len % 2);
        if (t !== 'EXIF' && t !== 'XMP ') {
          const c = Buffer.from(buf.subarray(i, Math.min(end, buf.length)));
          if (t === 'VP8X') c[8] &= ~0x0c; // clear the EXIF and XMP flags
          chunks.push(c);
        }
        i = end;
      }
      const body = Buffer.concat(chunks);
      const head = Buffer.from('RIFF0000WEBP', 'latin1');
      head.writeUInt32LE(body.length + 4, 4);
      return Buffer.concat([head, body]);
    }
  } catch { return null; }
  return null;
}
function cleanImage(v, maxBytes, field, { anon = false } = {}) {
  if (v == null || v === '') return null;
  if (typeof v !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v))
    fail(400, `${field} must be a PNG, JPEG, WebP or GIF image`);
  if (v.length * 0.75 > maxBytes) fail(400, `${field} is too large`);
  const [, type, b64] = /^data:image\/(png|jpeg|webp|gif);base64,(.+)$/.exec(v);
  if (type === 'gif') {
    if (anon) fail(400, 'GIFs can’t be posted in Mask mode. Try a photo instead.');
    return v;
  }
  const clean = stripMeta(Buffer.from(b64, 'base64'), type);
  if (!clean) fail(400, `${field} couldn’t be read. Try a different image.`);
  return `data:image/${type};base64,${clean.toString('base64')}`;
}

const rate = new Map();
function rateLimit(key, max, windowMs) {
  const t = now();
  const e = rate.get(key);
  if (!e || t - e.start > windowMs) { rate.set(key, { start: t, n: 1 }); return; }
  if (++e.n > max) fail(429, 'Slow down a little and try again in a minute.');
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
      if (size > MAX_BODY) { reject(new HttpError(413, 'That upload is too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { const v = JSON.parse(Buffer.concat(chunks).toString('utf8')); resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {}); } catch { reject(new HttpError(400, 'Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

// ---------- encryption at rest ----------
// DMs and "who wrote this masked post" are encrypted with DATA_KEY, which lives only in the server's
// environment (Render), never in the database. A stolen copy of the database can't read either.
// Older data sealed with the fallback key (derived from ADMIN_SECRET) can still be opened, so adding
// DATA_KEY later doesn't break anything.
const keyFrom = (s) => crypto.createHash('sha256').update('asiaras-data-key:' + s).digest();
const DATA_KEYS = [process.env.DATA_KEY, ADMIN_SECRET, process.env.TURSO_DATABASE_URL ? null : 'local-development-only']
  .filter(Boolean).map(keyFrom);
if (process.env.TURSO_DATABASE_URL && !process.env.DATA_KEY) console.warn('Warning: DATA_KEY is not set; using a key derived from ADMIN_SECRET. Set DATA_KEY in the environment.');
function seal(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', DATA_KEYS[0], iv);
  const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return 'v1:' + Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
}
function unseal(stored) {
  if (typeof stored !== 'string' || !stored.startsWith('v1:')) return stored; // legacy plaintext
  const buf = Buffer.from(stored.slice(3), 'base64');
  for (const key of DATA_KEYS) {
    try {
      const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12));
      d.setAuthTag(buf.subarray(12, 28));
      return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8');
    } catch { /* try the next key */ }
  }
  return null;
}
// A keyed fingerprint of the author, so "is this masked post mine?" works without storing who wrote it.
const anonTags = (userId) => DATA_KEYS.map((k) => crypto.createHmac('sha256', k).update('anon-owner:' + userId).digest('hex').slice(0, 40));
const anonTag = (userId) => anonTags(userId)[0];
const ownerId = (p) => (p.anon ? (Number(unseal(p.anon_owner)) || null) : p.user_id);
const isOwner = (p, me) => !!me && (p.anon ? !!p.anon_tag && anonTags(me.id).includes(p.anon_tag) : p.user_id === me.id);

// ---------- shapes ----------
const USER_COLS = `u.id, u.username, u.display_name, u.bio, u.location, u.website, u.accent, u.created_at, u.last_seen,
  u.is_admin, u.banned, u.mask_banned, u.show_online, u.pinned_post_id, u.avatar_v, u.banner_v,
  u.avatar IS NOT NULL AS has_avatar, u.banner IS NOT NULL AS has_banner`;
const avatarUrl = (u) => (u.has_avatar ? `/img/a/${encodeURIComponent(u.username)}?v=${u.avatar_v}` : null);
const card = (u) => ({ username: u.username, display_name: u.display_name, avatar: avatarUrl(u), accent: u.accent, bio: u.bio, admin: !!u.is_admin,
  ...(u.is_following !== undefined ? { is_following: !!u.is_following } : {}) });
const FOLLOWING_COL = 'EXISTS(SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = u.id) AS is_following';
const ANON = { username: null, display_name: 'Anonymous', avatar: null, accent: '#64748b', anon: true };

const POST_SELECT = `SELECT p.id, p.user_id, p.body, p.reply_to, p.repost_of, p.anon, p.anon_tag, p.mood, p.created_at, p.edited_at, p.image_alt, p.image IS NOT NULL AS has_image,
  u.username, u.display_name, u.accent, u.avatar_v, u.avatar IS NOT NULL AS has_avatar, u.is_admin,
  (SELECT COUNT(*) FROM likes WHERE post_id = p.id) AS n_likes,
  (SELECT COUNT(*) FROM posts r WHERE r.repost_of = p.id) AS n_reposts,
  (SELECT COUNT(*) FROM posts r WHERE r.reply_to = p.id) AS n_replies,
  EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?) AS did_like,
  EXISTS(SELECT 1 FROM posts r WHERE r.repost_of = p.id AND r.user_id = ? AND r.body = '' AND r.image IS NULL) AS did_repost,
  EXISTS(SELECT 1 FROM bookmarks WHERE post_id = p.id AND user_id = ?) AS did_bookmark,
  (SELECT CASE WHEN pp.anon = 1 THEN '' ELSE pu.username END FROM posts pp JOIN users pu ON pu.id = pp.user_id WHERE pp.id = p.reply_to) AS reply_to_user
  FROM posts p JOIN users u ON u.id = p.user_id`;
const meArgs = (me) => { const id = me ? me.id : 0; return [id, id, id]; };
// Hide banned authors and people I've blocked. Anonymous posts are exempt: filtering them by their real
// author would let anyone (or an admin) unmask the author by blocking/banning and watching what disappears.
const VISIBLE = `(p.anon = 1 OR (u.banned = 0 AND NOT EXISTS (SELECT 1 FROM blocks b, (SELECT ? AS me) m
  WHERE (b.blocker_id = m.me AND b.blocked_id = p.user_id) OR (b.blocker_id = p.user_id AND b.blocked_id = m.me))))`;
const blockedEither = (a, b) => get('SELECT 1 AS x FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)', [a, b, b, a]);
async function guardInteract(me, p) { if (!p.anon && await blockedEither(me.id, p.user_id)) fail(403, 'You can’t interact with this account'); }
const EDIT_WINDOW = 30 * 60e3;
const MOODS = ['glowing', 'chill', 'hyped', 'soft', 'blue', 'fired', 'curious', 'latenight'];
const isPlainRepost = (r) => r.repost_of && !r.body && !r.has_image;

function view(r, me) {
  const anon = !!r.anon;
  return {
    id: r.id, body: r.body, created_at: r.created_at, reply_to: r.reply_to,
    image: r.has_image ? `/img/p/${r.id}` : null, image_alt: r.image_alt || '', edited_at: r.edited_at || null,
    can_edit: !!(isOwner(r, me) && !isPlainRepost(r) && now() - r.created_at < EDIT_WINDOW),
    anon, mood: r.mood || '',
    author: anon ? ANON : { username: r.username, display_name: r.display_name, avatar: avatarUrl(r), accent: r.accent, admin: !!r.is_admin },
    reply_to_user: r.reply_to_user || null,
    likes: r.n_likes, reposts: r.n_reposts, replies: r.n_replies,
    liked: !!r.did_like, reposted: !!r.did_repost, bookmarked: !!r.did_bookmark,
    mine: isOwner(r, me),
    can_delete: !!(me && (isOwner(r, me) || me.is_admin)),
  };
}

async function hydrate(rows, me) {
  const ids = [...new Set(rows.filter((r) => r.repost_of).map((r) => r.repost_of))];
  const originals = new Map();
  if (ids.length) {
    for (const o of await all(`${POST_SELECT} WHERE p.id IN (${marks(ids)}) AND ${VISIBLE}`, [...meArgs(me), ...ids, me?.id ?? 0]))
      originals.set(o.id, view(o, me));
  }
  const out = [];
  for (const r of rows) {
    const v = view(r, me);
    if (r.repost_of) {
      v.original = originals.get(r.repost_of) || null;
      v.is_repost = isPlainRepost(r);
      if (v.is_repost && !v.original) continue;
    }
    out.push(v);
  }
  await attachPolls(out);
  await attachMyVotes(out, me);
  return out;
}
const validId = (id) => { const n = Number(id); if (!Number.isSafeInteger(n) || n <= 0) fail(404, 'That post doesn’t exist'); return n; };
// Returns null for posts the viewer may not see (suspended or blocked authors), except for admins.
const postById = async (id, me) => {
  id = validId(id);
  const r = await get(`${POST_SELECT} WHERE p.id = ? AND (? = 1 OR ${VISIBLE})`, [...meArgs(me), id, me?.is_admin ? 1 : 0, me?.id ?? 0]);
  return r ? (await hydrate([r], me))[0] : null;
};
const rawPost = async (id) => (await get('SELECT id, user_id, body, image IS NOT NULL AS has_image, reply_to, repost_of, anon, anon_tag, anon_owner, created_at FROM posts WHERE id = ?', [validId(id)])) || fail(404, 'That post doesn’t exist anymore');

async function notify(userId, actorId, type, postId = null, anon = false) {
  if (!userId || userId === actorId) return;
  // Masked actions skip the block filter: dropping them would reveal that the author is someone you blocked.
  if (!anon && await get('SELECT 1 AS x FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [userId, actorId])) return;
  if (['like', 'repost', 'follow'].includes(type) && await get('SELECT 1 AS x FROM notifications WHERE user_id = ? AND actor_id = ? AND type = ? AND post_id IS ?', [userId, actorId, type, postId])) return;
  await run('INSERT INTO notifications (user_id, actor_id, type, post_id, anon, created_at) VALUES (?, ?, ?, ?, ?, ?)', [userId, anon ? GHOST_ID : actorId, type, postId, anon ? 1 : 0, now()]);
  emit(userId, 'alert', { type });
}

const likeEsc = (t) => t.replace(/[\\%_]/g, (c) => '\\' + c);
const DUMMY = hashPassword('timing-equaliser');
const want = (body, had) => (typeof body.on === 'boolean' ? body.on : !had);
const extractTags = (t) => [...t.matchAll(/(?:^|[^\w&])#(\w{2,30})/g)].map((m) => m[1].toLowerCase());
const extractMentions = (t) => [...new Set([...t.matchAll(/(?:^|[^\w])@(\w{3,20})/g)].map((m) => m[1].toLowerCase()))];

const audit = (me, action, detail) => run('INSERT INTO admin_log (admin_id, admin_name, action, detail, created_at) VALUES (?, ?, ?, ?, ?)', [me.id, me.username, action, detail, now()]);

async function deletePosts(ids) {
  if (!ids.length) return;
  for (let i = 0; i < ids.length; i += 400) {
    const chunk = ids.slice(i, i + 400), m = marks(chunk);
    await batch([
      [`DELETE FROM likes WHERE post_id IN (${m})`, chunk],
      [`DELETE FROM bookmarks WHERE post_id IN (${m})`, chunk],
      [`DELETE FROM notifications WHERE post_id IN (${m})`, chunk],
      [`UPDATE reports SET resolved = 1 WHERE post_id IN (${m})`, chunk],
      [`UPDATE users SET pinned_post_id = NULL WHERE pinned_post_id IN (${m})`, chunk],
      [`DELETE FROM poll_options WHERE post_id IN (${m})`, chunk],
      [`DELETE FROM poll_votes WHERE post_id IN (${m})`, chunk],
      [`DELETE FROM posts WHERE id IN (${m})`, chunk],
    ]);
  }
}

// Recovery codes: 16 easy-to-read characters, shown to the user once; only a hash is stored.
const RC_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newRecoveryCode = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => RC_ALPHABET[crypto.randomInt(RC_ALPHABET.length)]).join('')).join('-');
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const codeHash = (c) => crypto.createHash('sha256').update('asiaras-recovery:' + normCode(c)).digest('hex');
const sameHash = (a, b) => !!a && !!b && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
async function issueRecoveryCode(userId) {
  const code = newRecoveryCode();
  await run('UPDATE users SET recovery_hash = ? WHERE id = ?', [codeHash(code), userId]);
  return code;
}
const tokenHash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
// "Keep me logged in": remembered sessions last 90 days and slide forward with use;
// others end when the browser closes (no Max-Age) and expire on the server after 24 hours.
const REMEMBER_TTL = 90 * 864e5, SHORT_TTL = 864e5;
function sessionCookie(req, token, remember) {
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  return `sid=${token}; HttpOnly; Path=/; SameSite=Lax${remember ? `; Max-Age=${REMEMBER_TTL / 1000}` : ''}${secure}`;
}
async function setSession(res, req, userId, remember = true) {
  const token = crypto.randomBytes(32).toString('hex');
  await run('INSERT INTO sessions (token, user_id, created_at, expires_at, remember) VALUES (?, ?, ?, ?, ?)',
    [tokenHash(token), userId, now(), now() + (remember ? REMEMBER_TTL : SHORT_TTL), remember ? 1 : 0]);
  res.setHeader('Set-Cookie', sessionCookie(req, token, remember));
}

async function profileOf(u, me) {
  const c = await get(`SELECT
      (SELECT COUNT(*) FROM follows WHERE followee_id = ?) AS followers,
      (SELECT COUNT(*) FROM follows WHERE follower_id = ?) AS following,
      (SELECT COUNT(*) FROM posts WHERE user_id = ? AND reply_to IS NULL AND anon = 0) AS posts,
      EXISTS(SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?) AS is_following,
      EXISTS(SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?) AS follows_you,
      EXISTS(SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?) AS blocked,
      EXISTS(SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?) AS blocks_you`,
  [u.id, u.id, u.id, me?.id ?? 0, u.id, u.id, me?.id ?? 0, me?.id ?? 0, u.id, u.id, me?.id ?? 0]);
  return {
    ...card(u), location: u.location, website: u.website, created_at: u.created_at,
    banner: u.has_banner ? `/img/b/${encodeURIComponent(u.username)}?v=${u.banner_v}` : null,
    followers: c.followers, following: c.following, posts: c.posts,
    is_me: !!(me && me.id === u.id), is_following: !!c.is_following, follows_you: !!c.follows_you,
    blocked: !!c.blocked, blocks_you: !!c.blocks_you, banned: !!u.banned,
  };
}

// ---------- routing ----------
const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ method, re, keys, handler });
};
const needAuth = (me) => me || fail(401, 'Log in to do that');
const needAdmin = (me) => (needAuth(me).is_admin ? me : fail(403, 'Admins only'));
const findUser = async (name) => (await get(`SELECT ${USER_COLS} FROM users u WHERE u.username = ?`, [name])) || fail(404, 'This account doesn’t exist');
const cursorOf = (url) => Number(url.searchParams.get('cursor')) || 0;
const PAGE = 20;

async function page(sqlWhere, args, me, { order = 'p.id DESC', cursorCol = 'p.id', cursor = 0, extraFrom = '' } = {}) {
  const rows = await all(`${POST_SELECT} ${extraFrom} WHERE ${sqlWhere} AND (? = 0 OR ${cursorCol} < ?) ORDER BY ${order} LIMIT ?`,
    [...meArgs(me), ...args, cursor, cursor, PAGE + 1]);
  const items = await hydrate(rows.slice(0, PAGE), me);
  const last = rows[PAGE - 1];
  return { items, next: rows.length > PAGE ? (cursorCol === 'p.id' ? last.id : last.cursor_val) : null };
}

// auth
route('POST', '/api/signup', async ({ body, req, res, ip }) => {
  rateLimit('signup:' + ip, 10, 3600e3);
  const username = cleanText(body.username, 20, 'Username');
  const password = typeof body.password === 'string' ? body.password : '';
  const display = cleanText(body.display_name, 50, 'Name') || username;
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) fail(400, 'Username must be 3–20 letters, numbers or underscores');
  if (password.length < 8) fail(400, 'Password must be at least 8 characters');
  if (password.length > 200) fail(400, 'Password is too long');
  if (await get('SELECT 1 AS x FROM users WHERE username = ?', [username])) fail(409, 'That username is taken');
  const { salt, hash } = hashPassword(password);
  const palette = ['#e11d48', '#db2777', '#7c3aed', '#2563eb', '#0891b2', '#059669', '#d97706', '#dc2626'];
  let r;
  try {
    r = await run(`INSERT INTO users (username, pw_hash, pw_salt, display_name, accent, created_at, last_seen)
      VALUES (?, ?, ?, ?, ?, ?, ?)`, [username, hash, salt, display, palette[crypto.randomInt(palette.length)], now(), now()]);
  } catch (e) { if (/UNIQUE/i.test(String(e.message))) fail(409, 'That username is taken'); throw e; }
  // Local development only: the very first account becomes admin. Hosted sites use ADMIN_SECRET instead.
  if (!process.env.TURSO_DATABASE_URL && !ADMIN_SECRET) {
    const firstId = (await get('SELECT MIN(id) AS id FROM users WHERE username != ?', [GHOST_NAME])).id;
    if (firstId === r.id) await run('UPDATE users SET is_admin = 1 WHERE id = ?', [r.id]);
  }
  await setSession(res, req, r.id, body.remember !== false);
  return { ok: true, recovery_code: await issueRecoveryCode(r.id) };
});
// Account lockout: 10 wrong passwords (or recovery codes) in a row lock the account for 15 minutes,
// whatever internet address they come from. Stored in the database, so it survives restarts.
const LOCK_AFTER = 10, LOCK_FOR = 15 * 60e3;
async function checkLock(u) {
  if (u && u.locked_until > now()) fail(429, `Too many wrong attempts. This account is locked for ${Math.ceil((u.locked_until - now()) / 60e3)} more minutes. You can also reset your password.`);
}
async function recordFailure(u) {
  if (!u) return;
  const n = (u.failed_logins || 0) + 1;
  if (n >= LOCK_AFTER) await run('UPDATE users SET failed_logins = 0, locked_until = ? WHERE id = ?', [now() + LOCK_FOR, u.id]);
  else await run('UPDATE users SET failed_logins = ? WHERE id = ?', [n, u.id]);
}
route('POST', '/api/login', async ({ body, req, res, ip }) => {
  rateLimit('login:' + ip, 20, 900e3);
  const u = await get('SELECT id, pw_hash, pw_salt, banned, failed_logins, locked_until FROM users WHERE username = ? AND username != ?', [String(body.username || '').trim().replace(/^@/, ''), GHOST_NAME]);
  if (String(body.password || '').length > 200) fail(401, 'Wrong username or password');
  await checkLock(u);
  const ok = checkPassword(String(body.password || ''), u ? u.pw_salt : DUMMY.salt, u ? u.pw_hash : DUMMY.hash);
  if (!u || !ok) { await recordFailure(u); fail(401, 'Wrong username or password'); }
  await run('UPDATE users SET failed_logins = 0, locked_until = 0 WHERE id = ?', [u.id]);
  if (u.banned) fail(403, 'This account has been suspended');
  await setSession(res, req, u.id, body.remember !== false);
  return { ok: true };
});
route('POST', '/api/logout', async ({ req, res }) => {
  const sid = parseCookies(req).sid;
  if (sid) await run('DELETE FROM sessions WHERE token = ?', [tokenHash(sid)]);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  return { ok: true };
});
route('POST', '/api/logout-all', async ({ me, res }) => {
  needAuth(me);
  await run('DELETE FROM sessions WHERE user_id = ?', [me.id]);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  return { ok: true };
});
route('POST', '/api/recover', async ({ body, req, res, ip }) => {
  // Forgot password: username + recovery code (or, for the site owner, the ADMIN_SECRET) + new password.
  rateLimit('recover:' + ip, 10, 3600e3);
  const username = String(body.username || '').trim().replace(/^@/, '');
  const pw = typeof body.new_password === 'string' ? body.new_password : '';
  if (pw.length < 8) fail(400, 'New password must be at least 8 characters');
  if (pw.length > 200) fail(400, 'Password is too long');
  const u = await get('SELECT id, banned, is_admin, recovery_hash, failed_logins, locked_until FROM users WHERE username = ? AND username != ?', [username, GHOST_NAME]);
  await checkLock(u);
  const given = String(body.code || '');
  const byCode = u && sameHash(codeHash(given), u.recovery_hash || '');
  // The admin code only resets admin accounts (the site owner's), never anyone else's.
  const bySecret = u && u.is_admin && ADMIN_SECRET && given.length === ADMIN_SECRET.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(ADMIN_SECRET));
  if (!u || (!byCode && !bySecret)) { await recordFailure(u); fail(400, 'That username and recovery code don’t match'); }
  if (u.banned) fail(403, 'This account has been suspended');
  const { salt, hash } = hashPassword(pw);
  await batch([['UPDATE users SET pw_hash = ?, pw_salt = ?, failed_logins = 0, locked_until = 0 WHERE id = ?', [hash, salt, u.id]], ['DELETE FROM sessions WHERE user_id = ?', [u.id]]]);
  if (bySecret && !byCode) await run('INSERT INTO admin_log (admin_id, admin_name, action, detail, created_at) VALUES (?, ?, ?, ?, ?)', [u.id, 'owner code', 'recover', `Password reset for @${username} with the admin code`, now()]);
  await setSession(res, req, u.id, body.remember !== false);
  return { ok: true, recovery_code: await issueRecoveryCode(u.id) };
});
route('POST', '/api/me/recovery-code', async ({ me, body }) => {
  needAuth(me);
  rateLimit('rc:' + me.id, 8, 900e3);
  const u = await get('SELECT pw_hash, pw_salt FROM users WHERE id = ?', [me.id]);
  if (String(body.password || '').length > 200 || !checkPassword(String(body.password || ''), u.pw_salt, u.pw_hash)) fail(400, 'Password is wrong');
  return { recovery_code: await issueRecoveryCode(me.id) };
});
route('POST', '/api/admin/claim', async ({ me, body, ip }) => {
  needAuth(me);
  rateLimit('claim:' + ip, 5, 3600e3);
  const given = Buffer.from(String(body.secret || ''));
  const want = Buffer.from(ADMIN_SECRET);
  if (!ADMIN_SECRET || given.length !== want.length || !crypto.timingSafeEqual(given, want)) fail(403, 'That admin code isn’t right');
  await run('UPDATE users SET is_admin = 1 WHERE id = ?', [me.id]);
  await audit(me, 'claim', `@${me.username} became an admin`);
  return { ok: true };
});
route('POST', '/api/me/delete', async ({ me, body, res }) => {
  needAuth(me);
  rateLimit('del:' + me.id, 5, 900e3);
  if (String(body.password || '').length > 200) fail(400, 'Password is wrong');
  const u = await get('SELECT pw_hash, pw_salt FROM users WHERE id = ?', [me.id]);
  if (!checkPassword(String(body.password || ''), u.pw_salt, u.pw_hash)) fail(400, 'Password is wrong');
  if (me.is_admin && (await get('SELECT COUNT(*) AS n FROM users WHERE is_admin = 1 AND banned = 0')).n <= 1)
    fail(400, 'You’re the only admin. Make someone else an admin before deleting your account.');
  // Masked posts stay up but are handed to a ghost account, so their disappearing can't tie them to you.
  await batch([
    ['UPDATE posts SET user_id = ? WHERE user_id = ? AND anon = 1', [GHOST_ID, me.id]],
    [`UPDATE posts SET anon_tag = NULL, anon_owner = NULL WHERE anon = 1 AND anon_tag IN (${marks(DATA_KEYS)})`, anonTags(me.id)],
    ['UPDATE notifications SET actor_id = ? WHERE actor_id = ? AND anon = 1', [GHOST_ID, me.id]],
  ]);
  const postIds = (await all('SELECT id FROM posts WHERE user_id = ?', [me.id])).map((r) => r.id);
  await deletePosts(postIds);
  await batch([
    ['DELETE FROM likes WHERE user_id = ?', [me.id]], ['DELETE FROM bookmarks WHERE user_id = ?', [me.id]],
    ['DELETE FROM follows WHERE follower_id = ? OR followee_id = ?', [me.id, me.id]],
    ['DELETE FROM blocks WHERE blocker_id = ? OR blocked_id = ?', [me.id, me.id]],
    ['DELETE FROM notifications WHERE user_id = ? OR (actor_id = ? AND anon = 0)', [me.id, me.id]],
    ['DELETE FROM messages WHERE sender_id = ? OR recipient_id = ?', [me.id, me.id]],
    ['DELETE FROM reports WHERE reporter_id = ?', [me.id]],
    ['DELETE FROM questions WHERE to_user = ?', [me.id]],
    [`UPDATE questions SET asker_tag = NULL, asker_owner = NULL WHERE asker_tag IN (${marks(DATA_KEYS)})`, anonTags(me.id)],
    ['DELETE FROM rooftop WHERE user_id = ?', [me.id]],
    ['DELETE FROM poll_votes WHERE user_id = ?', [me.id]],
    ['DELETE FROM sessions WHERE user_id = ?', [me.id]],
    ['DELETE FROM users WHERE id = ?', [me.id]],
  ]);
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
  return { ok: true };
});
route('GET', '/api/me', async ({ me }) => {
  if (!me) return { user: null };
  const c = await get(`SELECT (SELECT COUNT(*) FROM notifications n JOIN users u ON u.id = n.actor_id WHERE n.user_id = ? AND n.read = 0 AND (n.anon = 1 OR (u.banned = 0 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = n.user_id AND b.blocked_id = n.actor_id) OR (b.blocker_id = n.actor_id AND b.blocked_id = n.user_id))))) AS unread,
    (SELECT COUNT(*) FROM messages m JOIN users s ON s.id = m.sender_id WHERE m.recipient_id = ? AND m.read = 0 AND s.banned = 0
      AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = m.recipient_id AND b.blocked_id = m.sender_id) OR (b.blocker_id = m.sender_id AND b.blocked_id = m.recipient_id))) AS unread_dm`, [me.id, me.id]);
  return { user: { ...(await profileOf(me, me)), is_admin: !!me.is_admin, mask_banned: !!me.mask_banned, show_online: !!me.show_online, has_recovery: !!(await get('SELECT recovery_hash IS NOT NULL AS x FROM users WHERE id = ?', [me.id])).x, pinned_post_id: me.pinned_post_id, unread: c.unread, unread_dm: c.unread_dm,
    ask_open: !!(await get('SELECT ask_open FROM users WHERE id = ?', [me.id])).ask_open, questions: (await get('SELECT COUNT(*) AS n FROM questions WHERE to_user = ? AND answer IS NULL', [me.id])).n } };
});
route('PATCH', '/api/me', async ({ me, body }) => {
  needAuth(me);
  const sets = [], args = [];
  const field = (col, val) => { sets.push(`${col} = ?`); args.push(val); };
  if (body.display_name !== undefined) { const v = cleanText(body.display_name, 50, 'Name'); if (!v) fail(400, 'Name can’t be empty'); field('display_name', v); }
  if (body.bio !== undefined) field('bio', cleanText(body.bio, 160, 'Bio'));
  if (body.location !== undefined) field('location', cleanText(body.location, 30, 'Location'));
  if (body.website !== undefined) {
    const w = cleanText(body.website, 100, 'Website');
    if (w && !/^https?:\/\/[^\s]+\.[^\s]+$/.test(w)) fail(400, 'Website must start with http:// or https://');
    field('website', w);
  }
  if (body.ask_open !== undefined) { if (typeof body.ask_open !== 'boolean') fail(400, 'ask_open must be true or false'); field('ask_open', body.ask_open ? 1 : 0); }
  if (body.show_online !== undefined) { if (typeof body.show_online !== 'boolean') fail(400, 'show_online must be true or false'); field('show_online', body.show_online ? 1 : 0); }
  if (body.accent !== undefined) { if (!/^#[0-9a-fA-F]{6}$/.test(body.accent)) fail(400, 'Bad colour'); field('accent', body.accent); }
  if (body.avatar !== undefined) { field('avatar', cleanImage(body.avatar, 300e3, 'Profile photo')); field('avatar_v', now()); }
  if (body.banner !== undefined) { field('banner', cleanImage(body.banner, 700e3, 'Header photo')); field('banner_v', now()); }
  if (sets.length) await run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...args, me.id]);
  return { ok: true };
});
route('POST', '/api/me/password', async ({ me, body, sid }) => {
  needAuth(me);
  rateLimit('pw:' + me.id, 8, 900e3);
  if (String(body.current || '').length > 200 || String(body.next || '').length > 200) fail(400, 'Password is too long');
  const u = await get('SELECT pw_hash, pw_salt FROM users WHERE id = ?', [me.id]);
  if (!checkPassword(String(body.current || ''), u.pw_salt, u.pw_hash)) fail(400, 'Current password is wrong');
  const pw = String(body.next || '');
  if (pw.length < 8) fail(400, 'New password must be at least 8 characters');
  const { salt, hash } = hashPassword(pw);
  await batch([['UPDATE users SET pw_hash = ?, pw_salt = ? WHERE id = ?', [hash, salt, me.id]], ['DELETE FROM sessions WHERE user_id = ? AND token != ?', [me.id, tokenHash(sid)]]]);
  return { ok: true };
});

// people
route('GET', '/api/users', async ({ me, url }) => {
  const term = (url.searchParams.get('q') || '').trim().replace(/^@/, '');
  const limit = Math.max(1, Math.min(Math.floor(Number(url.searchParams.get('limit'))) || 20, 50));
  if (url.searchParams.get('suggest')) {
    const rows = await all(`SELECT ${USER_COLS}, 0 AS is_following, (SELECT COUNT(*) FROM follows f WHERE f.followee_id = u.id) AS fc FROM users u
      WHERE u.banned = 0 AND u.id != ? AND u.id NOT IN (SELECT followee_id FROM follows WHERE follower_id = ?)
      AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?))
      ORDER BY fc DESC, u.created_at DESC LIMIT ?`, [me?.id ?? 0, me?.id ?? 0, me?.id ?? 0, me?.id ?? 0, limit]);
    return { items: rows.map(card) };
  }
  const t = likeEsc(term);
  const rows = await all(`SELECT ${USER_COLS}, ${FOLLOWING_COL} FROM users u WHERE u.banned = 0 AND (? = '' OR u.username LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\')
    ORDER BY (u.username LIKE ? ESCAPE '\\') DESC, u.created_at DESC LIMIT ?`, [me?.id ?? 0, term, `%${t}%`, `%${t}%`, `${t}%`, limit]);
  return { items: rows.map(card) };
});
route('GET', '/api/users/:name', async ({ me, params }) => {
  const u = await findUser(params.name);
  const profile = await profileOf(u, me);
  if (u.banned && !me?.is_admin) fail(404, 'This account is suspended');
  const pinned = u.pinned_post_id ? await postById(u.pinned_post_id, me) : null;
  return { user: profile, pinned: pinned && !pinned.anon ? pinned : null };
});
route('GET', '/api/users/:name/posts', async ({ me, params, url }) => {
  const u = await findUser(params.name);
  const tab = url.searchParams.get('tab') || 'posts';
  const own = me && me.id === u.id;
  if (tab === 'masked' && !own) fail(403, 'Only you can see your masked posts');
  const anonClause = tab === 'masked' ? ' AND p.anon = 1' : ' AND p.anon = 0';
  const cursor = cursorOf(url);
  if (tab === 'likes') {
    if (!own) fail(403, 'Likes are private');
    return page(`k.user_id = ? AND ${VISIBLE}`, [u.id, me.id], me, { extraFrom: 'JOIN likes k ON k.post_id = p.id', cursor });
  }
  const where = tab === 'replies' ? 'p.reply_to IS NOT NULL' : tab === 'media' ? 'p.image IS NOT NULL' : tab === 'masked' ? '1 = 1' : 'p.reply_to IS NULL';
  if (!own && !me?.is_admin && (u.banned || (me && await blockedEither(me.id, u.id)))) return { items: [], next: null };
  if (tab === 'masked') return page(`p.anon = 1 AND p.anon_tag IN (${marks(DATA_KEYS)})`, anonTags(u.id), me, { cursor });
  return page(`p.user_id = ? AND ${where}${anonClause} AND u.banned = 0`, [u.id], me, { cursor });
});
const followList = async ({ params, me }) => {
  const u = await findUser(params.name);
  if (u.banned && !me?.is_admin) fail(404, 'This account is suspended');
  const sql = params.list === 'followers'
    ? `SELECT ${USER_COLS} FROM follows f JOIN users u ON u.id = f.follower_id WHERE f.followee_id = ? AND u.banned = 0 ORDER BY f.created_at DESC LIMIT 300`
    : `SELECT ${USER_COLS} FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ? AND u.banned = 0 ORDER BY f.created_at DESC LIMIT 300`;
  return { user: card(u), items: (await all(sql, [u.id])).map(card) };
};
route('GET', '/api/users/:name/followers', (c) => followList({ ...c, params: { ...c.params, list: 'followers' } }));
route('GET', '/api/users/:name/following', (c) => followList({ ...c, params: { ...c.params, list: 'following' } }));
route('POST', '/api/users/:name/follow', async ({ me, params, body }) => {
  needAuth(me);
  const u = await findUser(params.name);
  if (u.id === me.id) fail(400, 'You can’t follow yourself');
  const had = !!(await get('SELECT 1 AS x FROM follows WHERE follower_id = ? AND followee_id = ?', [me.id, u.id]));
  const on = want(body, had);
  if (!on) { await run('DELETE FROM follows WHERE follower_id = ? AND followee_id = ?', [me.id, u.id]); return { following: false }; }
  if (await get('SELECT 1 AS x FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [u.id, me.id])) fail(403, 'You can’t follow this account');
  if (!had) { await run('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)', [me.id, u.id, now()]); await notify(u.id, me.id, 'follow'); }
  return { following: true };
});
route('POST', '/api/users/:name/block', async ({ me, params, body }) => {
  needAuth(me);
  const u = await findUser(params.name);
  if (u.id === me.id) fail(400, 'You can’t block yourself');
  const had = !!(await get('SELECT 1 AS x FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [me.id, u.id]));
  if (!want(body, had)) { await run('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [me.id, u.id]); return { blocked: false }; }
  await batch([
    ['INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)', [me.id, u.id, now()]],
    ['DELETE FROM follows WHERE (follower_id = ? AND followee_id = ?) OR (follower_id = ? AND followee_id = ?)', [me.id, u.id, u.id, me.id]],
  ]);
  return { blocked: true };
});
route('GET', '/api/feed', async ({ me, url }) => {
  const tab = url.searchParams.get('tab') || 'foryou';
  const mood = MOODS.includes(url.searchParams.get('mood')) ? url.searchParams.get('mood') : '';
  const moodSql = mood ? ` AND p.mood = '${mood}'` : '';
  const cursor = cursorOf(url);
  const blockArg = me?.id ?? 0;
  if (tab === 'following') {
    needAuth(me);
    return page(`p.reply_to IS NULL${moodSql} AND ${VISIBLE} AND (p.user_id = ? OR p.anon_tag IN (${marks(DATA_KEYS)}) OR (p.anon = 0 AND p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)))`,
      [blockArg, me.id, ...anonTags(me.id), me.id], me, { cursor });
  }
  // "For you": engagement weighted by freshness, newest first as tie-breaker. Cursor is an offset.
  const t = now();
  const rows = await all(`${POST_SELECT} WHERE p.reply_to IS NULL${moodSql} AND p.created_at > ? AND ${VISIBLE} AND NOT (p.repost_of IS NOT NULL AND p.body = '' AND p.image IS NULL)
    ORDER BY ((n_likes + 2 * n_reposts + n_replies) * 3 + 1) * 1.0 / ((? - p.created_at) / 3600000.0 + 2) DESC, p.id DESC
    LIMIT ? OFFSET ?`, [...meArgs(me), t - 30 * 864e5, blockArg, t, PAGE + 1, cursor]);
  return { items: await hydrate(rows.slice(0, PAGE), me), next: rows.length > PAGE ? cursor + PAGE : null };
});
route('GET', '/api/feed/latest', async ({ me, url }) => {
  // number of new top-level posts newer than ?since (for the "Show N posts" pill)
  const since = Number(url.searchParams.get('since')) || 0;
  const following = url.searchParams.get('tab') === 'following' && me;
  const r = await get(`SELECT COUNT(*) AS n FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id > ? AND p.reply_to IS NULL AND ${VISIBLE}
    ${following ? 'AND p.anon = 0 AND p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)' : ''} AND p.user_id != ?`,
  following ? [since, me.id, me.id, me.id] : [since, me?.id ?? 0, me?.id ?? 0]);
  return { count: r.n };
});
route('GET', '/api/search', async ({ me, url }) => {
  const term = (url.searchParams.get('q') || '').trim().slice(0, 100);
  if (!term) return { items: [], next: null };
  const tag = /^#\w{2,30}$/.test(term) ? term.slice(1).toLowerCase() : null;
  const base = `${VISIBLE} AND NOT (p.repost_of IS NOT NULL AND p.body = '' AND p.image IS NULL) AND p.body LIKE ? ESCAPE '\\'`;
  if (!tag) return page(base, [me?.id ?? 0, `%${likeEsc(term)}%`], me, { cursor: cursorOf(url) });
  // Hashtags: LIKE finds candidates, then an exact tag match; keep scanning until a full page is found.
  let cursor = cursorOf(url); const found = [];
  for (let round = 0; round < 10 && found.length < PAGE; round++) {
    const rows = await all(`${POST_SELECT} WHERE ${base} AND (? = 0 OR p.id < ?) ORDER BY p.id DESC LIMIT 100`,
      [...meArgs(me), me?.id ?? 0, `%#${likeEsc(tag)}%`, cursor, cursor]);
    for (const r of rows) { cursor = r.id; if (extractTags(r.body).includes(tag)) found.push(r); if (found.length === PAGE) break; }
    if (rows.length < 100 && found.length < PAGE) { cursor = 0; break; }
  }
  return { items: await hydrate(found, me), next: found.length === PAGE && cursor ? cursor : null };
});
route('GET', '/api/bookmarks', async ({ me, url }) => {
  needAuth(me);
  return page(`b.user_id = ? AND ${VISIBLE}`, [me.id, me.id], me, { extraFrom: 'JOIN bookmarks b ON b.post_id = p.id', cursor: cursorOf(url) });
});
// A fingerprint of the front-end files, so open tabs can tell when a new version is live.
const APP_VERSION = crypto.createHash('sha256').update(['index.html', 'app.js', 'styles.css', 'moods.js'].map((f) => { try { return fs.readFileSync(path.join(PUBLIC, f)); } catch { return ''; } }).join('|')).digest('hex').slice(0, 12);
route('GET', '/api/version', () => ({ version: APP_VERSION }));
route('GET', '/api/sky', async ({ me }) => {
  // The Lantern Sky: every top-level post from the last 24 hours, as a lantern (mood colour, glow = warmth).
  const rows = await all(`${POST_SELECT} WHERE p.reply_to IS NULL AND p.created_at > ? AND ${VISIBLE}
    AND NOT (p.repost_of IS NOT NULL AND p.body = '' AND p.image IS NULL) ORDER BY p.id DESC LIMIT 150`, [...meArgs(me), me?.id ?? 0, now() - 864e5]);
  const lanterns = rows.map((r) => {
    const v = view(r, me);
    return { id: v.id, mood: v.mood, glow: v.likes + 2 * v.reposts + v.replies, created_at: v.created_at, anon: v.anon,
      who: v.author.display_name, snippet: (v.body || (v.image ? 'Photo' : '')).slice(0, 90) };
  });
  const counts = Object.fromEntries(MOODS.map((m) => [m, 0]));
  for (const r of await all(`SELECT p.mood, COUNT(*) AS n FROM posts p JOIN users u ON u.id = p.user_id WHERE p.reply_to IS NULL AND p.created_at > ? AND p.mood != ''
      AND ${VISIBLE} GROUP BY p.mood`, [now() - 864e5, me?.id ?? 0])) if (r.mood in counts) counts[r.mood] = r.n;
  const total = (await get(`SELECT COUNT(*) AS n FROM posts p JOIN users u ON u.id = p.user_id WHERE p.reply_to IS NULL AND p.created_at > ? AND ${VISIBLE}
      AND NOT (p.repost_of IS NOT NULL AND p.body = '' AND p.image IS NULL)`, [now() - 864e5, me?.id ?? 0])).n;
  return { lanterns, moods: counts, total, since: now() - 864e5 };
});
route('GET', '/api/trends', async ({ me }) => {
  // (online list below is only shared with signed-in members who haven't hidden their status)
  const tagCounts = new Map();
  for (const r of await all(`SELECT p.body FROM posts p JOIN users u ON u.id = p.user_id WHERE p.created_at > ? AND p.body LIKE ? AND ${VISIBLE} ORDER BY p.id DESC LIMIT 2000`, [now() - 7 * 864e5, '%#%', me?.id ?? 0]))
    for (const t of new Set(extractTags(r.body))) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
  const trending = [...tagCounts].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tag, count]) => ({ tag, count }));
  const stats = await get(`SELECT (SELECT COUNT(*) FROM users WHERE banned = 0) AS members,
    (SELECT COUNT(*) FROM posts WHERE NOT (repost_of IS NOT NULL AND body = '' AND image IS NULL)) AS posts`);
  const online = me ? (await all(`SELECT ${USER_COLS} FROM users u WHERE u.banned = 0 AND u.show_online = 1 AND u.id != ? AND u.last_seen > ? AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?)) ORDER BY u.last_seen DESC LIMIT 16`, [me.id, now() - 5 * 60e3, me.id, me.id])).map(card) : [];
  return { trending, stats, online };
});

// posts
route('POST', '/api/posts', async ({ me, body }) => {
  needAuth(me);
  rateLimit('post:' + me.id, 30, 60e3);
  const text = cleanText(body.body, 280, 'Post');
  const image = cleanImage(body.image, 900e3, 'Image', { anon: body.anon === true });
  const alt = image ? cleanText(body.image_alt, 1000, 'Image description') : '';
  const anon = body.anon === true;
  const mood = typeof body.mood === 'string' && MOODS.includes(body.mood) ? body.mood : '';
  const poll = cleanPoll(body.poll);
  if (!text && !image) fail(400, 'Write something or add a photo');
  if (poll && !text) fail(400, 'Add a question for your poll');
  if (anon) {
    const mb = await get('SELECT mask_banned FROM users WHERE id = ?', [me.id]);
    if (mb?.mask_banned) fail(403, 'Mask mode isn’t available on your account. You can still post with your name.');
  }
  let replyTo = body.reply_to ? await rawPost(body.reply_to) : null;
  let quoteOf = body.quote_of ? await rawPost(body.quote_of) : null;
  if (replyTo && isPlainRepost(replyTo)) replyTo = await rawPost(replyTo.repost_of);
  if (quoteOf && isPlainRepost(quoteOf)) quoteOf = await rawPost(quoteOf.repost_of);
  // Block checks are skipped for anonymous targets: a refusal would reveal who wrote them.
  for (const target of [replyTo, quoteOf].filter((t) => t && !t.anon)) {
    if (await get('SELECT 1 AS x FROM blocks WHERE blocker_id = ? AND blocked_id = ?', [target.user_id, me.id])) fail(403, 'You can’t reply to this account');
  }
  const r = await run('INSERT INTO posts (user_id, body, image, image_alt, reply_to, repost_of, anon, anon_tag, anon_owner, mood, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [anon ? GHOST_ID : me.id, text, image, alt, replyTo?.id ?? null, quoteOf?.id ?? null, anon ? 1 : 0, anon ? anonTag(me.id) : null, anon ? seal(me.id) : null, mood, now()]);
  if (poll) await batch(poll.map((t, i) => ['INSERT INTO poll_options (post_id, idx, text) VALUES (?, ?, ?)', [r.id, i, t]]));
  if (replyTo) { await notify(ownerId(replyTo), me.id, 'reply', r.id, anon); broadcast('counts', await postCounts(replyTo.id)); }
  else broadcast('post', { id: r.id });
  if (quoteOf) await notify(ownerId(quoteOf), me.id, 'quote', r.id, anon);
  for (const name of extractMentions(text)) {
    const u = await get('SELECT id FROM users WHERE username = ?', [name]);
    if (u && u.id !== replyTo?.user_id) await notify(u.id, me.id, 'mention', r.id, anon);
  }
  return { post: await postById(r.id, me) };
});
route('PATCH', '/api/posts/:id', async ({ me, params, body }) => {
  needAuth(me);
  const p = await rawPost(params.id);
  if (!isOwner(p, me)) fail(403, 'You can only edit your own posts');
  if (isPlainRepost(p)) fail(400, 'Reposts can’t be edited');
  if (now() - p.created_at > EDIT_WINDOW) fail(400, 'Posts can only be edited for 30 minutes');
  const text = cleanText(body.body, 280, 'Post');
  if (!text && !p.has_image) fail(400, 'A post can’t be empty');
  await run('UPDATE posts SET body = ?, edited_at = ? WHERE id = ?', [text, now(), p.id]);
  return { post: await postById(p.id, me) };
});
route('GET', '/api/posts/:id', async ({ me, params }) => {
  const raw = await rawPost(params.id);
  if (!raw.anon && !me?.is_admin) {
    const a = await get('SELECT banned FROM users WHERE id = ?', [raw.user_id]);
    if (a?.banned || (me && await blockedEither(me.id, raw.user_id))) fail(404, 'That post isn’t available');
  }
  const post = await postById(raw.id, me) || fail(404, 'That post doesn’t exist anymore');
  const ancestors = [];
  let parent = post.reply_to;
  while (parent && ancestors.length < 15) {
    const p = await postById(parent, me);
    if (!p) break;
    ancestors.unshift(p);
    parent = p.reply_to;
  }
  const rows = await all(`${POST_SELECT} WHERE p.reply_to = ? AND ${VISIBLE} ORDER BY n_likes DESC, p.id ASC LIMIT 300`, [...meArgs(me), post.id, me?.id ?? 0]);
  return { post, ancestors, replies: await hydrate(rows, me) };
});
route('DELETE', '/api/posts/:id', async ({ me, params }) => {
  needAuth(me);
  const p = await rawPost(params.id);
  if (!isOwner(p, me) && !me.is_admin) fail(403, 'You can only delete your own posts');
  if (!isOwner(p, me)) await audit(me, 'delete_post', `Deleted ${p.anon ? 'masked ' : ''}post #${p.id}`);
  // Only the post and its plain reposts go. Other people's replies and quotes stay ("post unavailable").
  const ids = [p.id, ...(await all("SELECT id FROM posts WHERE repost_of = ? AND body = '' AND image IS NULL", [p.id])).map((r) => r.id)];
  await deletePosts(ids);
  return { ok: true };
});
route('POST', '/api/posts/:id/like', async ({ me, params, body }) => {
  needAuth(me);
  const p = await rawPost(params.id);
  await guardInteract(me, p);
  const had = !!(await get('SELECT 1 AS x FROM likes WHERE user_id = ? AND post_id = ?', [me.id, p.id]));
  const on = want(body, had);
  if (!on && had) await run('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [me.id, p.id]);
  if (on && !had) { await run('INSERT OR IGNORE INTO likes (user_id, post_id, created_at) VALUES (?, ?, ?)', [me.id, p.id, now()]); await notify(ownerId(p), me.id, 'like', p.id); }
  const n = await get('SELECT COUNT(*) AS n FROM likes WHERE post_id = ?', [p.id]);
  broadcast('counts', await postCounts(p.id));
  return { liked: on, likes: n.n };
});
route('POST', '/api/posts/:id/repost', async ({ me, params, body }) => {
  needAuth(me);
  let p = await rawPost(params.id);
  if (isPlainRepost(p)) p = await rawPost(p.repost_of);
  await guardInteract(me, p);
  const mine = await get("SELECT id FROM posts WHERE user_id = ? AND repost_of = ? AND body = '' AND image IS NULL", [me.id, p.id]);
  const on = want(body, !!mine);
  if (!on && mine) await deletePosts([mine.id]);
  if (on && !mine) { await run("INSERT INTO posts (user_id, body, repost_of, created_at) VALUES (?, '', ?, ?)", [me.id, p.id, now()]); await notify(ownerId(p), me.id, 'repost', p.id); }
  const n = await get('SELECT COUNT(*) AS n FROM posts WHERE repost_of = ?', [p.id]);
  broadcast('counts', await postCounts(p.id));
  return { reposted: on, reposts: n.n };
});
route('POST', '/api/posts/:id/bookmark', async ({ me, params, body }) => {
  needAuth(me);
  const p = await rawPost(params.id);
  await guardInteract(me, p);
  const had = !!(await get('SELECT 1 AS x FROM bookmarks WHERE user_id = ? AND post_id = ?', [me.id, p.id]));
  const on = want(body, had);
  if (!on && had) await run('DELETE FROM bookmarks WHERE user_id = ? AND post_id = ?', [me.id, p.id]);
  if (on && !had) await run('INSERT OR IGNORE INTO bookmarks (user_id, post_id, created_at) VALUES (?, ?, ?)', [me.id, p.id, now()]);
  return { bookmarked: on };
});
route('POST', '/api/posts/:id/pin', async ({ me, params }) => {
  needAuth(me);
  const p = await rawPost(params.id);
  if (!isOwner(p, me)) fail(403, 'You can only pin your own posts');
  if (p.anon) fail(400, 'Anonymous posts can’t be pinned');
  const pinned = me.pinned_post_id === p.id;
  await run('UPDATE users SET pinned_post_id = ? WHERE id = ?', [pinned ? null : p.id, me.id]);
  return { pinned: !pinned };
});
route('POST', '/api/posts/:id/report', async ({ me, params, body }) => {
  needAuth(me);
  rateLimit('report:' + me.id, 20, 3600e3);
  const p = await rawPost(params.id);
  if (isOwner(p, me)) fail(400, 'You can’t report your own post');
  const reason = cleanText(body.reason, 200, 'Reason') || 'No reason given';
  await run('INSERT OR IGNORE INTO reports (reporter_id, post_id, reason, created_at) VALUES (?, ?, ?, ?)', [me.id, p.id, reason, now()]);
  return { ok: true };
});

// notifications
route('GET', '/api/notifications', async ({ me, url }) => {
  needAuth(me);
  const mentions = url.searchParams.get('tab') === 'mentions';
  const rows = await all(`SELECT n.id, n.type, n.post_id, n.anon, n.created_at, n.read, ${USER_COLS}, p.body AS post_body
    FROM notifications n JOIN users u ON u.id = n.actor_id LEFT JOIN posts p ON p.id = n.post_id
    WHERE n.user_id = ? AND (n.anon = 1 OR (u.banned = 0 AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = n.user_id AND b.blocked_id = n.actor_id) OR (b.blocker_id = n.actor_id AND b.blocked_id = n.user_id)))) ${mentions ? "AND n.type IN ('mention', 'reply', 'quote')" : ''} AND (? = 0 OR n.id < ?) ORDER BY n.id DESC LIMIT 60`, [me.id, cursorOf(url), cursorOf(url)]);
  return { items: rows.map((r) => ({ id: r.id, type: r.type, post_id: r.post_id, post_body: r.post_body, created_at: r.created_at, read: !!r.read, actor: r.anon ? ANON : card(r) })), next: rows.length === 60 ? rows[59].id : null };
});
route('POST', '/api/notifications/read', async ({ me }) => {
  needAuth(me);
  await run('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0', [me.id]);
  return { ok: true };
});

// direct messages
route('GET', '/api/dm', async ({ me }) => {
  needAuth(me);
  const rows = await all(`SELECT c.other_id, m.body, m.created_at, m.sender_id, ${USER_COLS},
      (SELECT COUNT(*) FROM messages x WHERE x.sender_id = c.other_id AND x.recipient_id = ? AND x.read = 0) AS unread
    FROM (SELECT CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS other_id, MAX(id) AS last_id
          FROM messages WHERE sender_id = ? OR recipient_id = ? GROUP BY other_id) c
    JOIN messages m ON m.id = c.last_id JOIN users u ON u.id = c.other_id
    WHERE u.banned = 0 ORDER BY c.last_id DESC LIMIT 100`, [me.id, me.id, me.id, me.id]);
  return { items: rows.map((r) => ({ user: card(r), last: { body: unseal(r.body) ?? '…', created_at: r.created_at, mine: r.sender_id === me.id }, unread: r.unread })) };
});
route('GET', '/api/dm/:name', async ({ me, params, url }) => {
  needAuth(me);
  const u = await findUser(params.name);
  if (u.banned && !me.is_admin) fail(404, 'This account is suspended');
  const after = Number(url.searchParams.get('after')) || 0;
  const rows = await all(`SELECT id, sender_id, body, created_at FROM messages
    WHERE ((sender_id = ? AND recipient_id = ?) OR (sender_id = ? AND recipient_id = ?)) AND id > ? ORDER BY id DESC LIMIT 300`,
  [me.id, u.id, u.id, me.id, after]);
  await run('UPDATE messages SET read = 1 WHERE sender_id = ? AND recipient_id = ? AND read = 0', [u.id, me.id]);
  const blocked = await get('SELECT 1 AS x FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)', [me.id, u.id, u.id, me.id]);
  return { user: card(u), can_send: !blocked && u.id !== me.id, items: rows.reverse().map((m) => ({ id: m.id, body: unseal(m.body) ?? '(message could not be decrypted)', created_at: m.created_at, mine: m.sender_id === me.id })) };
});
route('POST', '/api/dm/:name', async ({ me, params, body }) => {
  needAuth(me);
  rateLimit('dm:' + me.id, 40, 60e3);
  const u = await findUser(params.name);
  if (u.id === me.id) fail(400, 'You can’t message yourself');
  if (u.banned) fail(403, 'This account is suspended');
  if (await get('SELECT 1 AS x FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)', [me.id, u.id, u.id, me.id]))
    fail(403, 'You can’t message this account');
  const text = cleanText(body.body, 1000, 'Message');
  if (!text) fail(400, 'Message can’t be empty');
  const r = await run('INSERT INTO messages (sender_id, recipient_id, body, created_at) VALUES (?, ?, ?, ?)', [me.id, u.id, seal(text), now()]);
  const msg = { id: r.id, body: text, created_at: now() };
  emit(u.id, 'dm', { with: me.username, message: { ...msg, mine: false } });
  emit(me.id, 'dm', { with: u.username, message: { ...msg, mine: true } });
  return { message: { ...msg, mine: true } };
});
route('POST', '/api/dm/:name/typing', async ({ me, params }) => {
  needAuth(me);
  rateLimit('typing:' + me.id, 30, 60e3);
  const u = await findUser(params.name);
  if (!(await blockedEither(me.id, u.id))) emit(u.id, 'typing', { from: me.username });
  return { ok: true };
});

// admin
route('GET', '/api/admin/reports', async ({ me }) => {
  needAdmin(me);
  const rows = await all(`SELECT r.id, r.post_id, r.reason, r.created_at, ru.username AS reporter, CASE WHEN p.anon = 1 THEN NULL ELSE pu.username END AS author
    FROM reports r JOIN users ru ON ru.id = r.reporter_id JOIN posts p ON p.id = r.post_id JOIN users pu ON pu.id = p.user_id
    WHERE r.resolved = 0 ORDER BY r.id DESC LIMIT 100`);
  const out = [];
  for (const r of rows) out.push({ id: r.id, reason: r.reason, created_at: r.created_at, reporter: r.reporter, author: r.author, post: await postById(r.post_id, me) });
  return { items: out };
});
route('GET', '/api/admin/users/:name', async ({ me, params }) => {
  needAdmin(me);
  const u = await findUser(params.name.replace(/^@/, ''));
  return { user: { ...card(u), banned: !!u.banned, created_at: u.created_at } };
});
route('GET', '/api/admin/log', async ({ me }) => {
  needAdmin(me);
  const rows = await all('SELECT action, detail, created_at, admin_name AS admin FROM admin_log ORDER BY id DESC LIMIT 30');
  return { items: rows };
});
route('POST', '/api/admin/reports/:id/resolve', async ({ me, params }) => {
  needAdmin(me);
  const id = Number(params.id);
  const rep = Number.isSafeInteger(id) && id > 0 ? await get('SELECT id, resolved FROM reports WHERE id = ?', [id]) : null;
  if (!rep) fail(404, 'Report not found');
  if (rep.resolved) return { ok: true };
  await run('UPDATE reports SET resolved = 1 WHERE id = ?', [id]);
  await audit(me, 'dismiss', `Dismissed report #${id}`);
  return { ok: true };
});
route('POST', '/api/admin/users/:name/ban', async ({ me, params, body }) => {
  needAdmin(me);
  const u = await findUser(params.name);
  if (u.id === me.id) fail(400, 'You can’t suspend yourself');
  if (u.is_admin) fail(400, 'Admins can’t be suspended');
  if (typeof body.on !== 'boolean') fail(400, 'Say whether to suspend (on: true) or restore (on: false)');
  const banned = body.on ? 1 : 0;
  if (!!u.banned === !!banned) return { banned: !!banned };
  const stmts = [['UPDATE users SET banned = ? WHERE id = ?', [banned, u.id]]];
  if (banned) {
    stmts.push(['DELETE FROM sessions WHERE user_id = ?', [u.id]]);
    stmts.push(['UPDATE reports SET resolved = 1 WHERE post_id IN (SELECT id FROM posts WHERE user_id = ? AND anon = 0)', [u.id]]);
  }
  await batch(stmts);
  await audit(me, banned ? 'suspend' : 'restore', `${banned ? 'Suspended' : 'Restored'} @${u.username}`);
  return { banned: !!banned };
});
route('POST', '/api/admin/posts/:id/mask-unban', async ({ me, params }) => {
  needAdmin(me);
  const p = await rawPost(params.id);
  if (!p.anon) fail(400, 'That post isn’t masked');
  await run('UPDATE users SET mask_banned = 0 WHERE id = ?', [ownerId(p)]);
  await audit(me, 'mask_unban', `Restored Mask mode for the author of masked post #${p.id}`);
  return { ok: true };
});
route('POST', '/api/admin/posts/:id/mask-ban', async ({ me, params }) => {
  // Turns off Mask mode for whoever wrote this anonymous post. Nothing about the account is shown
  // or changed visibly, so admins never learn who it was.
  needAdmin(me);
  const p = await rawPost(params.id);
  if (!p.anon) fail(400, 'Use Suspend for posts with a name on them');
  await run('UPDATE users SET mask_banned = 1 WHERE id = ?', [ownerId(p)]);
  await audit(me, 'mask_ban', `Turned off Mask mode for the author of masked post #${p.id}`);
  return { ok: true };
});

const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { fail(404, 'Not found'); } };

// ===================== Live events (Server-Sent Events) =====================
// One open stream per browser tab. Events: alert, dm, typing, counts, post, rooftop, rooftop-del, question.
const streams = new Map(); // userId (0 = guest) -> Set<res>
function emit(userId, event, data) {
  for (const res of streams.get(userId) || []) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
function broadcast(event, data, filter) {
  for (const [uid, set] of streams) if (!filter || filter(uid)) for (const res of set) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
async function postCounts(id) {
  const c = await get(`SELECT (SELECT COUNT(*) FROM likes WHERE post_id = ?) AS likes, (SELECT COUNT(*) FROM posts WHERE repost_of = ?) AS reposts,
    (SELECT COUNT(*) FROM posts WHERE reply_to = ?) AS replies`, [id, id, id]);
  return { id, ...c };
}
async function openStream(req, res) {
  const sid = parseCookies(req).sid;
  const me = sid ? await get('SELECT u.id, u.banned FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND COALESCE(s.expires_at, s.created_at + ?) > ?', [tokenHash(sid), SESSION_TTL, now()]) : null;
  const uid = me && !me.banned ? me.id : 0;
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 5000\n\n');
  if (!streams.has(uid)) streams.set(uid, new Set());
  streams.get(uid).add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); streams.get(uid)?.delete(res); if (!streams.get(uid)?.size) streams.delete(uid); });
}

// ===================== Ask Me Masked =====================
// Anonymous questions to a person. The asker is stored only as an encrypted link + keyed fingerprint (like masked posts).
const questionView = (q) => ({ id: q.id, body: q.body, answer: q.answer || null, created_at: q.created_at, answered_at: q.answered_at || null });
route('POST', '/api/users/:name/ask', async ({ me, params, body }) => {
  needAuth(me);
  rateLimit('ask:' + me.id, 10, 600e3);
  const u = await findUser(params.name);
  if (u.id === me.id) fail(400, 'You can’t ask yourself a question');
  if (u.banned) fail(404, 'This account is suspended');
  const target = await get('SELECT ask_open FROM users WHERE id = ?', [u.id]);
  if (!target.ask_open) fail(403, `@${u.username} isn’t taking questions right now`);
  if (me.mask_banned) fail(403, 'Mask mode isn’t available on your account, so you can’t ask anonymously.');
  if (await blockedEither(me.id, u.id)) fail(403, 'You can’t send questions to this account');
  const text = cleanText(body.body, 300, 'Question');
  if (!text) fail(400, 'Write a question first');
  const r = await run('INSERT INTO questions (to_user, asker_tag, asker_owner, body, created_at) VALUES (?, ?, ?, ?, ?)', [u.id, anonTag(me.id), seal(me.id), text, now()]);
  await notify(u.id, me.id, 'question', null, true);
  emit(u.id, 'question', { id: r.id });
  return { ok: true };
});
route('GET', '/api/me/questions', async ({ me }) => {
  needAuth(me);
  const rows = await all('SELECT * FROM questions WHERE to_user = ? AND answer IS NULL ORDER BY id DESC LIMIT 100', [me.id]);
  return { items: rows.map(questionView) };
});
route('GET', '/api/users/:name/questions', async ({ me, params, url }) => {
  const u = await findUser(params.name);
  if ((u.banned && !me?.is_admin) || (me && !me.is_admin && me.id !== u.id && await blockedEither(me.id, u.id))) return { items: [], next: null };
  const cursor = cursorOf(url);
  const rows = await all('SELECT * FROM questions WHERE to_user = ? AND answer IS NOT NULL AND (? = 0 OR id < ?) ORDER BY id DESC LIMIT 21', [u.id, cursor, cursor]);
  return { items: rows.slice(0, 20).map((q) => ({ ...questionView(q), asked_by_me: !!me && anonTags(me.id).includes(q.asker_tag), mine: !!me && me.id === u.id })), next: rows.length > 20 ? rows[19].id : null };
});
route('POST', '/api/questions/:id/answer', async ({ me, params, body }) => {
  needAuth(me);
  const q = await get('SELECT * FROM questions WHERE id = ?', [validId(params.id)]);
  if (!q || q.to_user !== me.id) fail(404, 'Question not found');
  const answer = cleanText(body.answer, 500, 'Answer');
  if (!answer) fail(400, 'Write an answer first');
  await run('UPDATE questions SET answer = ?, answered_at = ? WHERE id = ?', [answer, now(), q.id]);
  await notify(Number(unseal(q.asker_owner)) || null, me.id, 'answer', null, false);
  return { question: questionView({ ...q, answer, answered_at: now() }) };
});
route('DELETE', '/api/questions/:id', async ({ me, params }) => {
  needAuth(me);
  const q = await get('SELECT id, to_user FROM questions WHERE id = ?', [validId(params.id)]);
  if (!q || (q.to_user !== me.id && !me.is_admin)) fail(404, 'Question not found');
  await run('DELETE FROM questions WHERE id = ?', [q.id]);
  return { ok: true };
});
route('POST', '/api/questions/:id/mask-ban', async ({ me, params }) => {
  // Lets you stop whoever sent an abusive question from asking anyone anything again, without revealing them.
  needAuth(me);
  const q = await get('SELECT id, to_user, asker_owner FROM questions WHERE id = ?', [validId(params.id)]);
  if (!q || (q.to_user !== me.id && !me.is_admin)) fail(404, 'Question not found');
  const asker = Number(unseal(q.asker_owner)) || null;
  if (asker) await run('UPDATE users SET mask_banned = 1 WHERE id = ?', [asker]);
  await run('DELETE FROM questions WHERE id = ?', [q.id]);
  if (me.is_admin) await audit(me, 'mask_ban', `Turned off Mask mode for the sender of question #${q.id}`);
  return { ok: true };
});

// ===================== Rooftop live chat =====================
// A group chat that wipes itself every day at sunrise (6:00 in ROOFTOP_TZ).
const ROOF_TZ = process.env.ROOFTOP_TZ || 'America/Chicago';
const localHour = (t) => Number(new Intl.DateTimeFormat('en-US', { timeZone: ROOF_TZ, hour: '2-digit', hourCycle: 'h23' }).format(new Date(t)));
function lastSunrise(t = now()) {
  const hour = Math.floor(t / 3600e3) * 3600e3;
  for (let k = 0; k <= 26; k++) { const ts = hour - k * 3600e3; if (localHour(ts) === 6) return ts; }
  return t - 864e5;
}
const nextSunrise = (t = now()) => { const last = lastSunrise(t); for (let k = 20; k <= 28; k++) { const ts = last + k * 3600e3; if (localHour(ts) === 6) return ts; } return last + 864e5; };
async function wipeRooftop() { await run('DELETE FROM rooftop WHERE created_at < ?', [lastSunrise()]); }
const roofView = (m, me) => ({
  id: m.id, body: m.body, created_at: m.created_at, anon: !!m.anon,
  author: m.anon ? ANON : { username: m.username, display_name: m.display_name, avatar: avatarUrl(m), accent: m.accent, admin: !!m.is_admin },
  mine: isOwner({ anon: m.anon, anon_tag: m.anon_tag, user_id: m.user_id }, me),
  can_delete: !!me && (isOwner({ anon: m.anon, anon_tag: m.anon_tag, user_id: m.user_id }, me) || !!me.is_admin),
});
const ROOF_SELECT = `SELECT r.id, r.user_id, r.body, r.anon, r.anon_tag, r.created_at, u.username, u.display_name, u.accent, u.avatar_v, u.avatar IS NOT NULL AS has_avatar, u.is_admin
  FROM rooftop r JOIN users u ON u.id = r.user_id`;
route('GET', '/api/rooftop', async ({ me }) => {
  await wipeRooftop();
  const rows = await all(`${ROOF_SELECT} WHERE ${VISIBLE.replace(/\bp\./g, 'r.')} ORDER BY r.id DESC LIMIT 200`, [me?.id ?? 0]);
  return { items: rows.reverse().map((m) => roofView(m, me)), wipes_at: nextSunrise(), since: lastSunrise() };
});
route('POST', '/api/rooftop', async ({ me, body }) => {
  needAuth(me);
  rateLimit('roof:' + me.id, 20, 60e3);
  const text = cleanText(body.body, 300, 'Message');
  if (!text) fail(400, 'Message can’t be empty');
  const anon = body.anon === true;
  if (anon && me.mask_banned) fail(403, 'Mask mode isn’t available on your account.');
  await wipeRooftop();
  const r = await run('INSERT INTO rooftop (user_id, body, anon, anon_tag, anon_owner, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [anon ? GHOST_ID : me.id, text, anon ? 1 : 0, anon ? anonTag(me.id) : null, anon ? seal(me.id) : null, now()]);
  const row = await get(`${ROOF_SELECT} WHERE r.id = ?`, [r.id]);
  const pub = roofView(row, null);
  // Named messages aren't sent to people who blocked (or were blocked by) the author.
  const blocked = anon ? new Set() : new Set((await all('SELECT blocker_id, blocked_id FROM blocks WHERE blocker_id = ? OR blocked_id = ?', [me.id, me.id])).map((b) => (b.blocker_id === me.id ? b.blocked_id : b.blocker_id)));
  broadcast('rooftop', pub, (uid) => !blocked.has(uid));
  return { message: roofView(row, me) };
});
route('DELETE', '/api/rooftop/:id', async ({ me, params }) => {
  needAuth(me);
  const m = await get('SELECT id, user_id, anon, anon_tag FROM rooftop WHERE id = ?', [validId(params.id)]);
  if (!m || (!isOwner(m, me) && !me.is_admin)) fail(404, 'Message not found');
  await run('DELETE FROM rooftop WHERE id = ?', [m.id]);
  broadcast('rooftop-del', { id: m.id });
  return { ok: true };
});

// ===================== Polls =====================
async function attachPolls(views) {
  const list = [];
  for (const v of views) { list.push(v); if (v.original) list.push(v.original); }
  const ids = [...new Set(list.map((v) => v.id))];
  if (!ids.length) return views;
  const opts = await all(`SELECT post_id, idx, text, (SELECT COUNT(*) FROM poll_votes pv WHERE pv.post_id = o.post_id AND pv.idx = o.idx) AS votes
    FROM poll_options o WHERE post_id IN (${marks(ids)}) ORDER BY post_id, idx`, ids);
  if (!opts.length) return views;
  const byPost = new Map();
  for (const o of opts) { if (!byPost.has(o.post_id)) byPost.set(o.post_id, []); byPost.get(o.post_id).push({ text: o.text, votes: o.votes }); }
  for (const v of list) if (byPost.has(v.id)) v.poll = { options: byPost.get(v.id), total: byPost.get(v.id).reduce((a, o) => a + o.votes, 0), voted: null };
  return views;
}
async function attachMyVotes(views, me) {
  if (!me) return views;
  const list = [];
  for (const v of views) { if (v.poll) list.push(v); if (v.original?.poll) list.push(v.original); }
  if (!list.length) return views;
  const ids = list.map((v) => v.id);
  const mine = new Map((await all(`SELECT post_id, idx FROM poll_votes WHERE user_id = ? AND post_id IN (${marks(ids)})`, [me.id, ...ids])).map((r) => [r.post_id, r.idx]));
  for (const v of list) v.poll.voted = mine.has(v.id) ? mine.get(v.id) : null;
  return views;
}
function cleanPoll(p) {
  if (p == null) return null;
  if (!Array.isArray(p)) fail(400, 'Poll options must be a list');
  const opts = p.map((o, i) => cleanText(o, 40, `Poll option ${i + 1}`)).filter(Boolean);
  if (opts.length < 2 || opts.length > 4) fail(400, 'A poll needs 2 to 4 options');
  if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) fail(400, 'Poll options must be different');
  return opts;
}
route('POST', '/api/posts/:id/vote', async ({ me, params, body }) => {
  needAuth(me);
  const p = await rawPost(params.id);
  await guardInteract(me, p);
  const n = (await get('SELECT COUNT(*) AS n FROM poll_options WHERE post_id = ?', [p.id])).n;
  const idx = Number(body.idx);
  if (!n) fail(400, 'This post has no poll');
  if (!Number.isInteger(idx) || idx < 0 || idx >= n) fail(400, 'Pick one of the options');
  await run('INSERT OR IGNORE INTO poll_votes (post_id, user_id, idx, created_at) VALUES (?, ?, ?, ?)', [p.id, me.id, idx, now()]);
  const [v] = await attachMyVotes(await attachPolls([{ id: p.id }]), me);
  broadcast('poll', { id: p.id, options: v.poll.options, total: v.poll.total });
  return { poll: v.poll };
});

// ===================== Mood calendar + badges =====================
const localDay = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: ROOF_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
route('GET', '/api/users/:name/extras', async ({ me, params }) => {
  const u = await findUser(params.name);
  if (u.banned && !me?.is_admin) fail(404, 'This account is suspended');
  // Only named posts count. Masked activity never appears here, or it could reveal who wrote masked posts.
  const since = now() - 182 * 864e5;
  const posts = await all('SELECT id, mood, created_at, reply_to FROM posts WHERE user_id = ? AND anon = 0 AND created_at > ? AND NOT (repost_of IS NOT NULL AND body = \'\' AND image IS NULL)', [u.id, since]);
  const days = new Map();
  for (const p of posts) {
    const d = localDay(p.created_at);
    if (!days.has(d)) days.set(d, { n: 0, moods: {} });
    const e = days.get(d); e.n++; if (p.mood) e.moods[p.mood] = (e.moods[p.mood] || 0) + 1;
  }
  const calendar = [...days].map(([date, e]) => ({ date, n: e.n, mood: Object.entries(e.moods).sort((a, b) => b[1] - a[1])[0]?.[0] || '' }));
  // streak: consecutive local days with a named post, ending today or yesterday
  let streak = 0;
  for (let k = 0; k < 365; k++) { const d = localDay(now() - k * 864e5); if (days.has(d)) streak++; else if (k > 0 || streak > 0) break; }
  const stats = await get(`SELECT
    (SELECT COUNT(*) FROM likes WHERE user_id = ?) AS gave,
    (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id WHERE p.user_id = ? AND p.anon = 0) AS got,
    (SELECT COUNT(*) FROM posts WHERE user_id = ? AND anon = 0 AND reply_to IS NOT NULL) AS replies,
    (SELECT COUNT(*) FROM users WHERE id <= ? AND username != ?) AS member_no,
    (SELECT COUNT(*) FROM questions WHERE to_user = ? AND answer IS NOT NULL) AS answered`, [u.id, u.id, u.id, u.id, GHOST_NAME, u.id, u.id]);
  const owlPosts = posts.filter((p) => localHour(p.created_at) < 5).length;
  const recent = await all('SELECT user_id, anon, created_at FROM posts WHERE created_at > ? ORDER BY id ASC', [now() - 90 * 864e5]);
  const firstOfDay = new Map();
  for (const p of recent) { const d = localDay(p.created_at); if (!firstOfDay.has(d)) firstOfDay.set(d, p); }
  const lamplighter = [...firstOfDay.values()].some((p) => !p.anon && p.user_id === u.id);
  const badges = [
    stats.member_no <= 100 && { id: 'founding', label: 'Founding Member', desc: `One of the first 100 people on Asiaras (#${stats.member_no})` },
    owlPosts >= 3 && { id: 'owl', label: 'Night Owl', desc: 'Posted after midnight at least 3 times' },
    lamplighter && { id: 'lamplighter', label: 'Lamplighter', desc: 'Lit the first window of the day' },
    stats.got >= 50 && { id: 'star', label: 'Glowing Star', desc: 'Received 50+ glows' },
    stats.gave >= 50 && { id: 'heart', label: 'Warm Heart', desc: 'Gave 50+ glows' },
    stats.replies >= 30 && { id: 'chatter', label: 'Chatterbox', desc: 'Wrote 30+ replies' },
    stats.answered >= 10 && { id: 'qa', label: 'Question Master', desc: 'Answered 10+ questions' },
  ].filter(Boolean);
  return { calendar, streak, badges, ask_open: !!(await get('SELECT ask_open FROM users WHERE id = ?', [u.id])).ask_open };
});

// ---------- images ----------
async function serveImage(res, sql, args) {
  const row = await get(sql, args);
  const m = row && row.data && /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/.exec(row.data);
  if (!m) { res.writeHead(404); return res.end(); }
  const buf = Buffer.from(m[2], 'base64');
  res.writeHead(200, { 'Content-Type': m[1], 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=31536000, immutable' });
  res.end(buf);
}

// ---------- static ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2' };
function serveStatic(req, res, pathname) {
  let file = path.normalize(path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(PUBLIC, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}

// ---------- server ----------
const SESSION_TTL = 90 * 864e5;
const CSP = ["default-src 'self'", "img-src 'self' data: blob:", "style-src 'self' 'unsafe-inline'",
  "font-src 'self'", "script-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'none'",
  "form-action 'self'", "frame-ancestors 'none'"].join('; ');
// Behind Render's proxy the real client is the LAST X-Forwarded-For entry (the proxy appends it);
// earlier entries are whatever the client sent. Without a known proxy, use the socket address.
function clientIp(req) {
  const xff = (req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return (process.env.RENDER || process.env.TRUST_PROXY) && xff.length ? xff[xff.length - 1] : req.socket.remoteAddress;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', CSP);
  if (req.headers['x-forwarded-proto'] === 'https') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  try {
    let m;
    if (req.method === 'GET' && (m = url.pathname.match(/^\/img\/(a|b|p)\/([^/]+)$/))) {
      let key; try { key = decodeURIComponent(m[2]); } catch { res.writeHead(404); return res.end(); }
      if (m[1] === 'p') return await serveImage(res, 'SELECT p.image AS data FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ? AND (p.anon = 1 OR u.banned = 0)', [Number(key)]);
      return await serveImage(res, `SELECT ${m[1] === 'a' ? 'avatar' : 'banner'} AS data FROM users WHERE username = ? AND banned = 0`, [key]);
    }
  } catch (e) { console.error(e); res.writeHead(500); return res.end(); }
  if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url.pathname);
  if (url.pathname === '/api/stream' && req.method === 'GET') { try { return await openStream(req, res); } catch (e) { console.error(e); res.writeHead(500); return res.end(); } }

  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  try {
    let match = null;
    for (const r of routes) { const mm = r.method === req.method && url.pathname.match(r.re); if (mm) { match = { r, m: mm }; break; } }
    if (!match) fail(404, 'Not found');
    // CSRF guard: writes must be JSON, which browsers won't send cross-site without CORS.
    if (req.method !== 'GET' && !(req.headers['content-type'] || '').startsWith('application/json')) fail(415, 'Expected JSON');
    const params = Object.fromEntries(match.r.keys.map((k, i) => [k, safeDecode(match.m[i + 1])]));
    const sid = parseCookies(req).sid;
    let me = sid ? await get(`SELECT ${USER_COLS}, s.remember AS s_remember, s.expires_at AS s_expires FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND COALESCE(s.expires_at, s.created_at + ${SESSION_TTL}) > ?`, [tokenHash(sid), now()]) : null;
    // Slide remembered sessions forward (at most once a day) so active people never get logged out.
    if (me && me.s_remember && me.s_expires && me.s_expires - now() < REMEMBER_TTL - 864e5) {
      run('UPDATE sessions SET expires_at = ? WHERE token = ?', [now() + REMEMBER_TTL, tokenHash(sid)]).catch(() => {});
      res.setHeader('Set-Cookie', sessionCookie(req, sid, true));
    }
    if (me && me.banned) me = null;
    if (me && now() - me.last_seen > 60e3) run('UPDATE users SET last_seen = ? WHERE id = ?', [now(), me.id]).catch(() => {});
    const body = req.method === 'GET' ? {} : await readBody(req);
    send(200, await match.r.handler({ req, res, url, params, me, body, ip: clientIp(req), sid }));
  } catch (e) {
    if (e instanceof HttpError) send(e.status, { error: e.message });
    else { console.error(e); send(500, { error: 'Something went wrong on our side. Try again.' }); }
  }
});

await db.batch(SCHEMA.split(';').map((s) => s.trim()).filter(Boolean), 'write');
// Migrations for databases created by older versions.
for (const sql of ['ALTER TABLE users ADD COLUMN ask_open INTEGER NOT NULL DEFAULT 1', 'ALTER TABLE posts ADD COLUMN anon_tag TEXT', 'ALTER TABLE posts ADD COLUMN anon_owner TEXT', 'ALTER TABLE users ADD COLUMN failed_logins INTEGER NOT NULL DEFAULT 0', 'ALTER TABLE users ADD COLUMN locked_until INTEGER NOT NULL DEFAULT 0', 'CREATE INDEX IF NOT EXISTS posts_anon_tag ON posts(anon_tag)', 'ALTER TABLE users ADD COLUMN recovery_hash TEXT', 'ALTER TABLE sessions ADD COLUMN expires_at INTEGER', 'ALTER TABLE sessions ADD COLUMN remember INTEGER NOT NULL DEFAULT 1']) {
  try { await db.execute(sql); } catch (e) { if (!/duplicate column/i.test(String(e.message))) throw e; }
}
await run(`INSERT OR IGNORE INTO users (username, pw_hash, pw_salt, display_name, banned, show_online, created_at) VALUES (?, ?, ?, 'Masked', 1, 0, ?)`,
  [GHOST_NAME, crypto.randomBytes(32).toString('hex'), crypto.randomBytes(16).toString('hex'), now()]);
const GHOST_ID = (await get('SELECT id FROM users WHERE username = ?', [GHOST_NAME])).id;
// One-time upgrade of older data: move masked-post authors and DMs to the encrypted form.
for (const p of await all('SELECT id, user_id FROM posts WHERE anon = 1 AND user_id != ? AND anon_owner IS NULL', [GHOST_ID]))
  await run('UPDATE posts SET user_id = ?, anon_tag = ?, anon_owner = ? WHERE id = ?', [GHOST_ID, anonTag(p.user_id), seal(p.user_id), p.id]);
await run('UPDATE notifications SET actor_id = ? WHERE anon = 1 AND actor_id != ?', [GHOST_ID, GHOST_ID]);
for (const m of await all("SELECT id, body FROM messages WHERE body NOT LIKE 'v1:%'")) await run('UPDATE messages SET body = ? WHERE id = ?', [seal(m.body), m.id]);
// Re-encrypt anything sealed with an older key so only DATA_KEY is needed from now on.
const openWithPrimary = (v) => { try { const buf = Buffer.from(v.slice(3), 'base64'); const d = crypto.createDecipheriv('aes-256-gcm', DATA_KEYS[0], buf.subarray(0, 12)); d.setAuthTag(buf.subarray(12, 28)); d.update(buf.subarray(28)); d.final(); return true; } catch { return false; } };
if (DATA_KEYS.length > 1) {
  for (const m of await all("SELECT id, body FROM messages WHERE body LIKE 'v1:%'")) if (!openWithPrimary(m.body)) { const t = unseal(m.body); if (t !== null) await run('UPDATE messages SET body = ? WHERE id = ?', [seal(t), m.id]); }
  for (const p of await all('SELECT id, anon_owner FROM posts WHERE anon = 1 AND anon_owner IS NOT NULL')) if (!openWithPrimary(p.anon_owner)) { const uid = unseal(p.anon_owner); if (uid) await run('UPDATE posts SET anon_owner = ?, anon_tag = ? WHERE id = ?', [seal(uid), anonTag(uid), p.id]); }
}
server.listen(PORT, () => console.log(`Asiaras is running at http://localhost:${PORT} (${process.env.TURSO_DATABASE_URL ? 'Turso' : 'local file'} database)`));
