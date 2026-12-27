# Stilltape

Free web app that turns photos into retro instant prints: vintage film filters, paper frames, handwritten captions, realistic photo mockups and HD export. Everything runs in the browser, so photos never leave the user's device.

## Pages

| URL | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | Static landing page (plain HTML + CSS, no JavaScript) for search engines and Pinterest |
| `/editor/` | `editor/index.html` → `src/` | The React photo editor |
| `/editor/?mode=mockups` | `editor/index.html` → `src/` | Photographic mockup editor |

The retired collage implementation has been removed. Old collage URLs still open Mockups instead.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:3000 (landing) and http://localhost:3000/editor/
npm run build      # outputs to dist/
npm run lint       # type-check
```

## Fonts

All eleven font families are self-hosted from pinned Fontsource packages. The original caption choices remain available; Vite emits hashed WOFF2 files and browsers load the needed subsets. Font license texts are in `public/licenses/fonts/` and included in each build.

## Deploy

Deployed on Vercel. `vercel.json` adds trailing slashes (`/editor` → `/editor/`) and long cache headers for built assets.

## Domain

Production canonical URL: https://www.stilltape.com/. The landing page and editor use the same domain in their metadata and sitemap.

## Release verification

Before promoting a preview to production, run `npm ci`, `npm audit`, `npm run lint`, `npm run build`, and `python3 scripts/check-seo.py`. See [the production readiness report](docs/production-readiness.md) for the latest verification and manual release gates.

Bundled software notices are served at `/licenses/software/README.txt`; font notices remain under `/licenses/fonts/`.
