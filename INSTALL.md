# Install and deploy

## Requirements

- Node.js 20 or later
- npm

## Run locally

```bash
npm install
npm run dev          # builds the in-app help, then starts http://localhost:3000
```

Production build:

```bash
npm run build        # also rebuilds the help
npm start
```

## In-app help

The help shown in the app comes from `content/help/`, one Markdown file per section or page:

- The front matter holds the page `title` and a one-line `summary` shown under the section title.
- The body is the section's help panel.
- An `<!-- info: <section>.<question> -->` marker followed by a `## Heading` starts an info card for that question. Threat Course of Action steps use `tcoa.step.<step>`.
- `{ft:14}` prints a measurement in the assessment's units (14 ft or 4.3 m).
- `guide-<name>.md` files are full guide pages, opened at `#/help/<name>`.

`npm run help` rebuilds `src/generated/help.json` from these files (it runs automatically before `dev` and `build`). It also copies `docs/* - User Guide.pdf` to `public/user-guide.pdf`, which the app links to.

## Environment variables

Set these in Vercel (Project → Settings → Environment Variables). For local work, copy `.env.example` to `.env.local` and fill it in; `.env*` files other than the example are git-ignored.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | Optional. A Google Maps Platform API key with Places API (New) and Routes API enabled. Restrict it to your site's domain and to those two APIs. |

## Deploy on Vercel

1. Import the repository in Vercel. It detects Next.js; no build settings are needed.
2. Add the environment variable above if you want address suggestions.
3. Each push to `main` deploys to production. Users get the new version the next time they open the app with a signal.

## Project layout

| Path | What it holds |
| --- | --- |
| `content/help/` | In-app help source |
| `src/lib/schema.ts` | Sections, questions and pick-lists. The screens, report and worksheet all follow it. |
| `src/lib/migrate.ts` | Upgrades assessments saved by earlier versions |
| `src/lib/report.ts`, `src/lib/docx.ts` | Report content, PDF view and Word export |
| `src/lib/db.ts` | On-device storage and backup files |
| `src/components/` | Screens |
| `public/sw.js` | Offline cache |
