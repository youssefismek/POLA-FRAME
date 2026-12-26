# Stilltape

Free web app that turns photos into retro instant prints: vintage film filters, paper frames, handwritten captions, realistic photo mockups and HD export. Everything runs in the browser, so photos never leave the user's device.

## Pages

| URL | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | Static landing page (plain HTML + CSS, no JavaScript) for search engines and Pinterest |
| `/editor/` | `editor/index.html` → `src/` | The React photo editor |
| `/editor/?mode=mockups` | `editor/index.html` → `src/` | Photographic mockup editor |

The legacy collage implementation is retained internally for possible future templates. Old collage URLs open Mockups instead.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000 (landing) and http://localhost:3000/editor/
npm run build      # outputs to dist/
npm run lint       # type-check
```

## Deploy

Deployed on Vercel. `vercel.json` adds trailing slashes (`/editor` → `/editor/`) and long cache headers for built assets.

## Domain

Production canonical URL: https://www.stilltape.com/. The landing page and editor use the same domain in their metadata and sitemap.
