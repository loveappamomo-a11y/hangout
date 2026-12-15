# Hangout

A free, self-hosted community site in the style of the 2000s social portals: a three-column layout with a shoutbox, online members and a member of the day, plus modern social features.

**Features:** sign up and log in · profiles with a picture, banner, mood, bio, location, website and profile colour · posts with pictures · likes · reposts · quote posts · replies and threads · follow and unfollow · Everyone, Following and Popular feeds · #hashtags and trending tags · @mentions · notifications · shoutbox · member search · online members · random member · member of the day · new members · community stats · password change.

It has **no dependencies**: Node's built-in SQLite stores everything in `data/hangout.db`.

## Run it on your computer

You need Node.js 22.13 or newer (`node --version`).

```powershell
node server.js
```

Then open http://localhost:3000.

## Put it online for free

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/loveappamomo-a11y/hangout)

`render.yaml` sets up a free Render web service. On Render's free plan, **the database is erased whenever the site restarts, redeploys, or sleeps after about 15 minutes with no visitors**. Use it for a demo, or pick a host below that keeps your data.

Other people can only sign up once it runs on a server. These free options work:

| Host | Notes |
|---|---|
| **Render** (render.com), free web service | Easiest: connect a GitHub repo, start command `node server.js`. The free tier **wipes the disk on redeploy and sleeps when idle**, so accounts and posts get lost. Fine for a demo. |
| **Fly.io**, small VM + 1 GB volume | Data survives. Mount a volume and set `DB_PATH=/data/hangout.db`. Needs a card on file, but a small app stays within the free allowance. |
| **Oracle Cloud Always Free** VM | Truly free and data survives. More setup: install Node, run with `pm2`, put Caddy or nginx in front for HTTPS. |
| Your own PC + **Cloudflare Tunnel** | Free. The site is online only while your PC is on. |

Settings (environment variables):
- `PORT`: the port to listen on (default 3000; hosts usually set it for you).
- `DB_PATH`: where the database file lives (default `data/hangout.db`). Point it at a persistent disk.

## Rename it

Change `SITE` at the top of `public/app.js`, the `<title>` and logo in `public/index.html`, and the welcome text in `viewAuth` / `renderBanner`.

## Before you launch publicly

- Always serve it over HTTPS (Render, Fly and Cloudflare do this for you).
- Pictures are stored inside the database. That's fine for a small community. For thousands of users, move them to object storage.
- There is no moderation yet: no admin role, reporting or blocking. Add those before you open it to strangers.
- Back up `data/hangout.db` regularly.
