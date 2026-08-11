# Company News Tracker

Track news for a list of companies, refreshed once a day, with email
digests when something new comes in. Built with Next.js (App Router),
Prisma + Postgres, NextAuth (magic-link sign-in), Resend for email, and
free Google News RSS as the news source.

## How it works

- Anyone can sign in with just an email address (a magic link, no
  passwords) — supports multiple users, each with their own list.
- Add a company by name; it's tracked once a day going forward.
- A Vercel Cron job hits `/api/cron/refresh` at 12:00 UTC daily, pulls
  the latest Google News RSS results per company, stores new articles,
  and emails each user a digest of what's new across their list (only
  when there's something new — no empty emails). One run a day is the
  max the free Vercel Hobby plan allows for cron jobs; if you upgrade
  to Pro later, add more times to the `schedule` in `vercel.json`
  (e.g. `"0 12,22 * * *"` for twice a day).
- Removing a company just unsubscribes you; if no one else is tracking
  it, its data is cleaned up.

## 1. Local setup

```bash
npm install
cp .env.example .env   # fill in the values described below
npx prisma migrate dev --name init
npm run dev
```

## 2. Accounts you'll need (all have free tiers)

1. **Postgres database** — easiest is Vercel's own Postgres (Storage tab
   in your Vercel project → Create Database → Postgres), or Neon/Supabase
   if you'd rather. Copy the connection string into `DATABASE_URL`.
2. **Resend** (resend.com) — for sending emails. Create an API key for
   `RESEND_API_KEY`. Verify a sending domain (or use their shared test
   domain while you try it out) and set `EMAIL_FROM` to an address on it,
   e.g. `News Tracker <updates@yourdomain.com>`.
3. **NEXTAUTH_SECRET** — any random string. Generate one with
   `openssl rand -base64 32`.
4. **CRON_SECRET** — another random string, same command. This is what
   protects the refresh endpoint from being triggered by randoms.

## 3. Deploy to Vercel

```bash
npm i -g vercel   # if you don't have it
vercel
```

Then in the Vercel project dashboard:

1. **Settings → Environment Variables** — add everything from
   `.env.example` with your real values. Set `NEXTAUTH_URL` to your
   deployed URL (e.g. `https://your-app.vercel.app`).
2. **Storage** — if you used Vercel Postgres, it wires `DATABASE_URL` in
   automatically; otherwise paste your own connection string.
3. Once env vars are set, redeploy (`vercel --prod`) so the build picks
   them up.
4. Run the migration against your production database once:
   ```bash
   DATABASE_URL="<your prod connection string>" npx prisma migrate deploy
   ```
5. **Cron Jobs** — nothing else to do here; `vercel.json` already
   registers a daily schedule (`0 12 * * *` UTC — adjust the hour to
   taste, e.g. shift it to land in your morning). Vercel automatically
   sends `Authorization: Bearer $CRON_SECRET` on cron-triggered requests
   once that env var exists, which is what the refresh route checks.

That's it — visit your deployed URL, sign in with your email, and start
adding companies. You can also trigger a refresh manually any time to
test it:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" https://your-app.vercel.app/api/cron/refresh
```

## Notes / things worth knowing

- Google News RSS is free and needs no API key, but it's not an official
  API — if you want more reliable structured results later (and don't
  mind a paid key), swap the implementation in `src/lib/news.ts` for
  NewsAPI.org or similar; nothing else needs to change.
- Company name matching is a plain text search against Google News. For
  companies with generic names, add disambiguating keywords when you
  add them (e.g. search query "Acme Corp software" instead of just
  "Acme").
- Articles are deduped by URL, so re-running the refresh job never
  double-emails the same story.
