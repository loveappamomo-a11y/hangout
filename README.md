# Asiaras

A free community social network with a "night market" look (plum night theme, cream day theme) and **Mask mode**, which lets anyone post or reply anonymously.

## What makes it different

- **Night City.** The top of the home page is a neon city skyline at night. Every post from the last 24 hours lights up a window in its mood colour; warmer posts sit on higher floors, older posts on the left and newer on the right. The three hottest posts become glowing neon signs on the rooftops. Click a window or sign to open the post, and use the mood chips to filter the feed ("Tonight the city feels chill").
- **Moods.** Tag any post as Glowing, Chill, Hyped, Soft, Blue, Fired up, Curious or Late-night.
- **Glow, Pass, Keep.** Our own reactions: Glow (light up a post), Pass (share it with your followers) and Keep (save it privately).
- **Mask mode.** Post or reply anonymously, with privacy enforced by the server and covered by automated tests.
- **Ask Me Masked.** Anyone can send you an anonymous question; your answers appear in your profile's Q&A tab. You can switch it off, and stop abusive senders without learning who they are.
- **Rooftop.** A live group chat above Night City that wipes itself clean at sunrise (6:00 in `ROOFTOP_TZ`, default America/Chicago), with Mask mode.
- **Live updates.** Glows, passes, replies, polls, alerts, DMs (with "typing…") and Rooftop messages arrive instantly over a server-sent event stream.
- **Polls** with 2–4 options, a six-month **mood calendar** on every profile, and **badges and streaks** (masked activity never counts).

## Features

- **Buzzing** and **Following** timelines, a "new posts" pill, infinite scroll, and an **Online now** list (members only, with an opt-out)
- Posts up to 280 characters with a photo and alt text, #tags, @mentions and links. You can edit a post for 30 minutes.
- **Mask mode**: post or reply without your name. Nobody, admins included, can see who wrote a masked post. Admins can delete a masked post, or quietly turn off Mask mode for its author, without learning who it is. Only you can see your own masked posts, in a private **Masked** tab on your profile. If you delete your account, your masked posts stay up, detached from you.
- Like, repost, quote, threaded replies, save, share, and pin a post to your profile
- Follow, block, report
- Private messages (Inbox)
- Grouped alerts
- Discover: rising tags, people and post search
- Admin page: account lookup, suspend or restore (with confirmation), grouped reports, and an action log
- Settings: night/day theme, online-status privacy, password, log out everywhere, delete account
- Works on phones, tablets and desktops. Keyboard shortcuts: `n` new post, `/` search, `j`/`k` move between posts.

## Run locally

Needs Node.js 22.13+.

```powershell
npm install
node server.js
```

Run the privacy and safety tests with `npm test`.

Open http://localhost:3000. Locally, data is stored in `data/hangout.db`, and the first account you create becomes the admin.

## Hosting (free): Render + Turso

1. **Turso**: create a database, copy its URL (`libsql://…`) and create an auth token.
2. **Render**: in the service's **Environment** tab, set:
   - `TURSO_DATABASE_URL`: the database URL
   - `TURSO_AUTH_TOKEN`: the token
   - `ADMIN_SECRET`: a long secret phrase that only you know
   - `DATA_KEY`: a long random value (use Render's **Generate**). It encrypts DMs and masked-post authorship. Keep it safe: without it that data can't be read.
3. Sign up on the live site, then go to **Settings > Admin access** and enter your `ADMIN_SECRET` to become admin.

Without the Turso variables the app falls back to a local file, which Render's free plan erases on every restart.

## Security

- Passwords are hashed with scrypt; sessions and recovery codes are stored only as hashes.
- **Encrypted at rest:** private messages and the link between a masked post and its author are encrypted (AES-256-GCM) with `DATA_KEY`, which lives only in the server environment. A stolen copy of the database can't read DMs or unmask masked posts.
- Accounts lock for 15 minutes after 10 wrong passwords or recovery codes. Per-IP rate limits apply to logins, sign-ups, posts, DMs and reports.
- The admin code can only reset admin accounts.
- Strict Content-Security-Policy (no third-party scripts, styles or fonts), HSTS, no framing, JSON-only writes (CSRF protection), parameterised SQL everywhere.
- Photo metadata (GPS, camera) is stripped on the server.
- `npm test` runs 30 checks, including one that opens the raw database like an attacker would.
