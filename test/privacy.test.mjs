// End-to-end tests for Asiaras' safety promises. Run with: npm test
// Starts a throwaway server on a temporary database and plays each role through the real HTTP API.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createClient } from '@libsql/client';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asiaras-test-'));
const PORT = 3900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
const SECRET = 'test-admin-secret-phrase';
let server;

class Client {
  constructor() { this.cookie = ''; }
  async call(method, url, body) {
    const res = await fetch(BASE + url, {
      method, headers: { 'Content-Type': 'application/json', cookie: this.cookie },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
    const c = res.headers.get('set-cookie');
    if (c) this.cookie = c.split(';')[0];
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, text };
  }
  get(u) { return this.call('GET', u); }
  post(u, b) { return this.call('POST', u, b); }
}
const users = {};
async function signup(name) {
  const c = new Client();
  const r = await c.post('/api/signup', { username: name, password: 'password123', display_name: name.toUpperCase() });
  assert.equal(r.status, 200, r.text);
  users[name] = c;
  return c;
}
const leaks = (text, name) => text.toLowerCase().includes(name.toLowerCase());

before(async () => {
  server = spawn(process.execPath, ['server.js'], {
    cwd: root, env: { ...process.env, PORT: String(PORT), DB_PATH: path.join(dir, 'test.db'), ADMIN_SECRET: SECRET, TURSO_DATABASE_URL: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(BASE + '/api/trends')).ok) break; } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  for (const n of ['admin_al', 'masker', 'reader', 'blocker']) await signup(n);
  const claim = await users.admin_al.post('/api/admin/claim', { secret: SECRET });
  assert.equal(claim.status, 200, claim.text);
});
after(async () => {
  server?.kill();
  await new Promise((r) => setTimeout(r, 300));
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Windows may still hold the file; it's in the temp folder */ }
});

test('admin rights only come from the secret, never from signing up first', async () => {
  const me = await users.reader.get('/api/me');
  assert.equal(me.data.user.is_admin, false);
  const wrong = await users.reader.post('/api/admin/claim', { secret: 'nope' });
  assert.equal(wrong.status, 403);
});

test('a masked post never exposes its author anywhere', async () => {
  const target = (await users.reader.post('/api/posts', { body: 'target post for replies' })).data.post;
  const masked = (await users.masker.post('/api/posts', { body: 'masked words @reader', anon: true, mood: 'soft', reply_to: target.id })).data.post;
  assert.equal(masked.author.username, null);
  for (const c of [users.reader, users.admin_al, new Client()]) {
    for (const url of ['/api/feed', `/api/posts/${masked.id}`, `/api/posts/${target.id}`, '/api/sky', '/api/search?q=masked', '/api/notifications', '/api/users/masker/posts', '/api/users/masker/posts?tab=replies']) {
      const r = await c.get(url);
      assert.ok(!leaks(r.text, 'masker'), `${url} leaked the masked author`);
    }
  }
  await users.reader.post(`/api/posts/${masked.id}/report`, { reason: 'Spam' });
  const reports = await users.admin_al.get('/api/admin/reports');
  assert.ok(!leaks(reports.text, 'masker'), 'admin report queue leaked the masked author');
  const own = await users.masker.get('/api/users/masker/posts?tab=masked');
  assert.ok(own.data.items.some((p) => p.id === masked.id && p.mine), 'owner should see their masked post');
  const other = await users.reader.get('/api/users/masker/posts?tab=masked');
  assert.equal(other.status, 403);
});

test('blocking or suspending cannot be used to unmask an author', async () => {
  const masked = (await users.masker.post('/api/posts', { body: 'probe for block and ban', anon: true })).data.post;
  await users.masker.post('/api/posts', { body: 'probe mention @blocker', anon: true });
  await users.blocker.post('/api/users/masker/block', { on: true });
  const feed = await users.blocker.get('/api/feed');
  assert.ok(feed.data.items.some((p) => p.id === masked.id), 'masked post vanished for the blocker');
  const notes = await users.blocker.get('/api/notifications');
  assert.ok(notes.text.includes('probe mention'), 'masked mention was dropped for the blocker');
  const before = (await users.reader.get('/api/notifications')).data.items.filter((n) => n.actor.anon).length;
  await users.admin_al.post('/api/admin/users/masker/ban', { on: true });
  const guestFeed = await new Client().get('/api/feed');
  assert.ok(guestFeed.data.items.some((p) => p.id === masked.id), 'masked post vanished when its author was suspended');
  const afterBan = (await users.reader.get('/api/notifications')).data.items.filter((n) => n.actor.anon).length;
  assert.equal(afterBan, before, 'masked alerts changed when the author was suspended');
  await users.admin_al.post('/api/admin/users/masker/ban', { on: false });
  await users.blocker.post('/api/users/masker/block', { on: false });
  users.masker = new Client();
  await users.masker.post('/api/login', { username: 'masker', password: 'password123' });
});

test('suspension is explicit and hides named posts everywhere, including by link and in threads', async () => {
  const p = (await users.reader.post('/api/posts', { body: 'named post by reader' })).data.post;
  const reply = (await users.blocker.post('/api/posts', { body: 'reply to reader', reply_to: p.id })).data.post;
  assert.deepEqual((await users.admin_al.post('/api/admin/users/reader/ban', { on: true })).data, { banned: true });
  assert.deepEqual((await users.admin_al.post('/api/admin/users/reader/ban', { on: true })).data, { banned: true }, 'suspending twice must not restore');
  const guest = new Client();
  assert.equal((await guest.get(`/api/posts/${p.id}`)).status, 404);
  const thread = await guest.get(`/api/posts/${reply.id}`);
  assert.ok(!thread.text.includes('named post by reader'), 'suspended author leaked through thread ancestors');
  assert.equal((await guest.get('/api/users/reader/followers')).status, 404);
  await users.admin_al.post('/api/admin/users/reader/ban', { on: false });
  users.reader = new Client();
  await users.reader.post('/api/login', { username: 'reader', password: 'password123' });
});

test('blocks apply both ways to named posts and interactions', async () => {
  const p = (await users.blocker.post('/api/posts', { body: 'blocker named post' })).data.post;
  await users.blocker.post('/api/users/reader/block', { on: true });
  assert.equal((await users.reader.post(`/api/posts/${p.id}/like`, { on: true })).status, 403);
  assert.equal((await users.reader.get(`/api/posts/${p.id}`)).status, 404);
  const feed = await users.reader.get('/api/feed');
  assert.ok(!feed.text.includes('blocker named post'));
  const prof = await users.reader.get('/api/users/blocker/posts');
  assert.equal(prof.data.items.length, 0);
  await users.blocker.post('/api/users/reader/block', { on: false });
});

test('blocking hides you from Online now and suggestions in both directions', async () => {
  await users.blocker.get('/api/me'); // marks blocker as recently online
  await users.blocker.post('/api/users/reader/block', { on: true });
  const online = await users.reader.get('/api/trends');
  assert.ok(!online.text.includes('"blocker"'), 'blocked user still sees the blocker online');
  const sugg = await users.reader.get('/api/users?suggest=1&limit=50');
  assert.ok(!sugg.data.items.some((u) => u.username === 'blocker'), 'blocker suggested to the person they blocked');
  const sugg2 = await users.blocker.get('/api/users?suggest=1&limit=50');
  assert.ok(!sugg2.data.items.some((u) => u.username === 'reader'), 'blocked person suggested to the blocker');
  await users.blocker.post('/api/users/reader/block', { on: false });
});

test('deleting an account keeps masked posts up, detached from the account', async () => {
  const c = await signup('leaver');
  const m = (await c.post('/api/posts', { body: 'farewell masked words', anon: true })).data.post;
  await c.post('/api/posts', { body: 'farewell named words' });
  assert.equal((await c.post('/api/me/delete', { password: 'password123' })).status, 200);
  const guest = new Client();
  const r = await guest.get(`/api/posts/${m.id}`);
  assert.equal(r.status, 200, 'masked post should stay up');
  assert.ok(!leaks(r.text, 'leaver'));
  assert.ok(!(await guest.get('/api/feed')).text.includes('farewell named words'));
});

test('photo metadata (EXIF/GPS) is stripped on upload', async () => {
  const payload = Buffer.from('Exif\0\0SECRET-GPS-51.5N', 'latin1');
  const len = Buffer.alloc(2); len.writeUInt16BE(payload.length + 2);
  const jpg = Buffer.concat([Buffer.from('FFD8FFE1', 'hex'), len, payload, Buffer.from('FFDA000C0103010002110311003F00AABBFFD9', 'hex')]);
  const post = (await users.masker.post('/api/posts', { body: 'pic', anon: true, image: 'data:image/jpeg;base64,' + jpg.toString('base64') })).data.post;
  const img = await (await fetch(BASE + post.image)).arrayBuffer();
  assert.ok(!Buffer.from(img).toString('latin1').includes('SECRET-GPS'));
});

test('password recovery works with the recovery code or the owner code, and only those', async () => {
  const c = new Client();
  const r = await c.post('/api/signup', { username: 'forgetful', password: 'password123' });
  const code = r.data.recovery_code;
  assert.match(code, /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const guest = new Client();
  assert.equal((await guest.post('/api/recover', { username: 'forgetful', code: 'AAAA-BBBB-CCCC-DDDD', new_password: 'newpass123' })).status, 400);
  const ok = await guest.post('/api/recover', { username: 'forgetful', code: code.toLowerCase().replace(/-/g, ' '), new_password: 'newpass123' });
  assert.equal(ok.status, 200, ok.text);
  assert.notEqual(ok.data.recovery_code, code, 'a fresh code is issued');
  assert.equal((await new Client().post('/api/recover', { username: 'forgetful', code, new_password: 'again12345' })).status, 400, 'old code is single-use');
  assert.equal((await c.get('/api/me')).data.user, null, 'other sessions are logged out');
  const fresh = new Client();
  assert.equal((await fresh.post('/api/login', { username: 'forgetful', password: 'newpass123' })).status, 200);
  const notOwner = await new Client().post('/api/recover', { username: 'forgetful', code: SECRET, new_password: 'ownerreset1' });
  assert.equal(notOwner.status, 400, 'the admin code must not reset ordinary accounts');
  const owner = await new Client().post('/api/recover', { username: 'admin_al', code: SECRET, new_password: 'password123' });
  assert.equal(owner.status, 200, 'the site owner can reset their own admin account with the admin code');
  users.admin_al = owner.status === 200 ? (() => { const c = new Client(); return c; })() : users.admin_al;
  await users.admin_al.post('/api/login', { username: 'admin_al', password: 'password123' });
});

test('"keep me logged in" controls how long the login lasts', async () => {
  const kept = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'reader', password: 'password123', remember: true }) });
  assert.match(kept.headers.get('set-cookie'), /Max-Age=7776000/);
  const brief = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'reader', password: 'password123', remember: false }) });
  assert.doesNotMatch(brief.headers.get('set-cookie'), /Max-Age/);
});

test('10 wrong passwords lock the account for 15 minutes, from any address', async () => {
  await new Client().post('/api/signup', { username: 'locky', password: 'rightpass1' });
  for (let i = 0; i < 10; i++) assert.equal((await new Client().post('/api/login', { username: 'locky', password: 'wrong' + i })).status, 401);
  const locked = await new Client().post('/api/login', { username: 'locky', password: 'rightpass1' });
  assert.equal(locked.status, 429, 'even the right password is refused while locked');
  assert.match(locked.data.error, /locked/);
});

test('a stolen copy of the database cannot read DMs or unmask masked posts', async () => {
  const a = await signup('thief_target');
  await a.post('/api/dm/reader', { body: 'my secret plan TOPSECRET42' });
  const m = (await a.post('/api/posts', { body: 'masked confession ZEBRA99', anon: true })).data.post;
  await a.post('/api/posts', { body: 'masked reply to reader', anon: true, reply_to: m.id });
  const db = createClient({ url: pathToFileURL(path.join(dir, 'test.db')).href });
  const me = (await db.execute({ sql: 'SELECT id FROM users WHERE username = ?', args: ['thief_target'] })).rows[0].id;
  const msgs = (await db.execute('SELECT body FROM messages')).rows;
  assert.ok(msgs.length > 0 && msgs.every((r) => String(r.body).startsWith('v1:')), 'every DM is encrypted');
  assert.ok(!msgs.some((r) => String(r.body).includes('TOPSECRET42')), 'DM text is not readable');
  const masked = (await db.execute('SELECT user_id, anon_owner, anon_tag FROM posts WHERE anon = 1')).rows;
  assert.ok(masked.length > 0);
  for (const r of masked) {
    assert.notEqual(Number(r.user_id), Number(me), 'masked post is not stored under its author');
    assert.ok(!String(r.anon_owner ?? '').includes(String(me)) || String(r.anon_owner).startsWith('v1:'), 'author link is encrypted');
  }
  const notes = (await db.execute('SELECT actor_id FROM notifications WHERE anon = 1')).rows;
  assert.ok(notes.every((r) => Number(r.actor_id) !== Number(me)), 'masked alerts do not store the real author');
  db.close();
  const own = await a.get('/api/users/thief_target/posts?tab=masked');
  assert.ok(own.data.items.some((p) => p.id === m.id && p.mine), 'the author can still see and manage their masked posts');
  const thread = await users.reader.get('/api/dm/thief_target');
  assert.ok(thread.text.includes('TOPSECRET42'), 'the recipient can still read the DM');
});

test('Ask Me Masked never reveals who asked, even in the database', async () => {
  const asker = await signup('curious_cat');
  const target = await signup('answerer');
  assert.equal((await asker.post('/api/users/answerer/ask', { body: 'What is your favourite song?' })).status, 200);
  const inbox = await target.get('/api/me/questions');
  assert.equal(inbox.data.items.length, 1);
  assert.ok(!leaks(inbox.text, 'curious_cat'), 'inbox must not reveal the asker');
  const alerts = await target.get('/api/notifications');
  assert.ok(!leaks(alerts.text, 'curious_cat'), 'alerts must not reveal the asker');
  const qid = inbox.data.items[0].id;
  assert.equal((await target.post(`/api/questions/${qid}/answer`, { answer: 'Anything by the night market band' })).status, 200);
  const pub = await new Client().get('/api/users/answerer/questions');
  assert.equal(pub.data.items.length, 1);
  assert.ok(!leaks(pub.text, 'curious_cat'));
  const mine = await asker.get('/api/users/answerer/questions');
  assert.equal(mine.data.items[0].asked_by_me, true, 'the asker can see it was their question');
  assert.ok((await asker.get('/api/notifications')).text.includes('answer'), 'the asker is told when it is answered');
  const db = createClient({ url: pathToFileURL(path.join(dir, 'test.db')).href });
  const askerId = (await db.execute({ sql: 'SELECT id FROM users WHERE username = ?', args: ['curious_cat'] })).rows[0].id;
  const row = (await db.execute('SELECT * FROM questions')).rows[0];
  assert.ok(String(row.asker_owner).startsWith('v1:') && !Object.values(row).some((v) => Number(v) === Number(askerId)), 'the asker is only stored encrypted');
  db.close();

  await target.call('PATCH', '/api/me', { ask_open: false });
  assert.equal((await asker.post('/api/users/answerer/ask', { body: 'again?' })).status, 403, 'people can turn questions off');
});

test('Rooftop: masked messages stay masked, and old messages are wiped', async () => {
  const c = users.reader;
  const named = await c.post('/api/rooftop', { body: 'hello rooftop' });
  assert.equal(named.status, 200);
  const masked = await c.post('/api/rooftop', { body: 'secret rooftop thought', anon: true });
  assert.equal(masked.data.message.mine, true);
  const seen = await new Client().get('/api/rooftop');
  const m = seen.data.items.find((x) => x.body === 'secret rooftop thought');
  assert.ok(m && m.anon && m.author.username === null);
  assert.ok(seen.data.wipes_at > Date.now(), 'tells people when it wipes');
  const db = createClient({ url: pathToFileURL(path.join(dir, 'test.db')).href });
  await db.execute({ sql: 'UPDATE rooftop SET created_at = ? WHERE body = ?', args: [Date.now() - 2 * 864e5, 'hello rooftop'] });
  db.close();
  const after = await new Client().get('/api/rooftop');
  assert.ok(!after.text.includes('hello rooftop'), 'messages from before sunrise are wiped');
});

test('polls: one vote per person, results add up', async () => {
  const p = (await users.reader.post('/api/posts', { body: 'Tea or coffee?', poll: ['Tea', 'Coffee'] })).data.post;
  assert.equal(p.poll.options.length, 2);
  assert.equal((await users.blocker.post(`/api/posts/${p.id}/vote`, { idx: 1 })).data.poll.total, 1);
  assert.equal((await users.blocker.post(`/api/posts/${p.id}/vote`, { idx: 0 })).data.poll.voted, 1, 'second vote is ignored');
  assert.equal((await users.blocker.post(`/api/posts/${p.id}/vote`, { idx: 9 })).status, 400);
  assert.equal((await users.reader.post('/api/posts', { body: 'bad', poll: ['only one'] })).status, 400);
});

test('mood calendar and badges never count masked posts', async () => {
  const c = users.blocker;
  const total = async () => (await new Client().get('/api/users/blocker/extras')).data.calendar.reduce((n, d) => n + d.n, 0);
  const before = await total();
  await c.post('/api/posts', { body: 'masked and blue', mood: 'blue', anon: true });
  assert.equal(await total(), before, 'a masked post must not change the calendar');
  await c.post('/api/posts', { body: 'named and chill', mood: 'chill' });
  assert.equal(await total(), before + 1, 'a named post does');
});

test('bad input returns clean errors, never 500', async () => {
  const guest = new Client();
  for (const url of ['/api/posts/abc', '/api/posts/-1', '/api/users/%E0%A4%A', '/api/posts/%E0%A4%A']) {
    const r = await guest.get(url);
    assert.ok(r.status >= 400 && r.status < 500, `${url} gave ${r.status}`);
  }
  assert.ok((await users.reader.post('/api/posts', { body: 'x', reply_to: 'abc' })).status < 500);
  assert.ok((await users.admin_al.post('/api/admin/reports/abc/resolve', {})).status < 500);
  const r = await guest.get('/api/users?limit=-1');
  assert.ok(r.data.items.length <= 50);
});
