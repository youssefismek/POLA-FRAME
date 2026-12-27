# Stilltape — pre-launch asset and license audit

**Review date:** 27 December 2026  
**Reviewed branch:** stilltape-rebrand, SEO commit 73badbca9532e35a83c235cb1b534f9652b0de3b.  
**Status:** technical/provenance review completed; legal clearance pending. This is not a legal opinion. No production assets, policies, or application behavior were changed.

## 1. Image asset inventory

I inspected the site images, previews, and available local generated source PNGs (outside the Git repository). Each active mockup visually matches a separate generated placeholder scene or generated layered sources; the visible preview photos match a generated four-panel contact sheet. This establishes useful provenance, not independent proof of non-infringement. Source identifiers below are local filename prefixes identifying the originals; preserve the actual files, dates, creation records, and applicable generation terms in a private archive.

| Asset / public path | Matching generated source prefix (exec-…) | Recommendation |
|---|---|---|
| hero/scrapbook-desk.webp, og-image.jpg | ae78604d | Conditional keep; inspect/remove recognizable camera product marks/design cues |
| hero/scrapbook-desk-mobile.webp | 41010861 | Same as desktop |
| hero/hero-card.webp | 5ae7b1f9 | Conditional keep: original blank taped paper |
| hero/stilltape-film.webp | cddd4cf5 | Conditional keep: generated print scene / inspect detail |
| samples/photo-0.webp through photo-3.webp | 93ef5f4b | Conditional keep: four generated scenes, including group portrait; record generation provenance, do not claim actual model releases |
| mockups/denim-pocket.webp + preview | eb589ca9 | Redesign composition: too close to the supplied Pinterest reference (pocket, print placement); keep perspective mapping concept |
| mockups/silk-trio.webp + preview | 26dcd85d | Conditional keep after similarity review; vary placement/material if needed |
| mockups/lace-trio.webp + preview | 8940afde | Similar reference composition; vary lace, print positions, table and lighting |
| mockups/blue-camera.webp + preview | 15a5e2ff | Redesign as fictional unbranded instant camera, not recognizable Instax product |
| mockups/camera-spread.webp + preview | 13c9646c | Redesign camera body; remove recognizable rainbow stripe/brand cues |
| mockups/white-camera.webp + preview | 2181f517 | Redesign unbranded camera body and framing |
| mockups/handheld-camera.webp + preview | 8dca5954 | Redesign camera body and spatial arrangement |
| mockups/denim-in-hand.webp + preview | f1118e8b | Conditional keep after similarity review; consider different hand pose / print angle |
| mockups/birthday-wall.webp, birthday-digits.webp, birthday-foreground.webp, birthday-balloons-preview.webp | 8cf9c8c3 (wall), 1da7ee8d (digits), 77c01f13 (foreground) | Conditional keep; vary scene composition from reference if needed; generated layers allow independent edits |
| favicon.svg, apple-touch-icon.png | project brand graphic; source ownership not independently verified | Keep subject to logo and name clearance |

Source comparison was visual, not forensic/pixel-level or a reverse-image search. No original visible Pinterest portraits appear in the reviewed current previews, but they were used as inspiration. A generated alternative can still be too similar to a third-party work or depict recognizable marks. Do not distribute a Pinterest photograph as a template merely because it has been edited or the original image aperture has been replaced. Obtain appropriate permissions covering modification, web publication, and end-user downloadable composite exports, or create meaningfully distinct scenes. Prefer original photography with documented releases where applicable or independently designed, brand-free generated imagery.

### Old and unreferenced public files

The following files were not referenced by the current app/page source scan. They remain publicly servable when Vite copies the public directory; remove from the deployment after confirming no external links need them (retain a private archive if useful):

- public/hero/camera.webp, clip-pink.webp, clip-silver.webp, coffee.webp, eraser.webp, friends.webp, hdlabel.webp, mat-small.webp, mat.webp, paper.webp, pencil.webp, ruler.webp, sunsets.webp.
- public/og-image.png: old POLA FRAME social graphic; current metadata uses og-image.jpg.

Legacy src/data/mockups.ts includes external Unsplash backgrounds and portraits for the removed collage tab. Remove unused collage data and verify no remote image requests remain. If reused, record the actual original photo source and applicable license plus any separate depicted-person/logo rights. The Unsplash license is broad but does not clear all depicted rights.

## 2. Font and code license findings

- Google Fonts families in current editor/homepage: Caveat, Architects Daughter, Reenie Beanie, Permanent Marker, Shadows Into Light, Gochi Hand, Just Another Hand, JetBrains Mono, VT323, Rubik Mono One, Space Grotesk (11 unique families).
- Google Fonts offers open-source fonts usable commercially; confirm each exact font/version/license, self-host appropriate WOFF2 files, and include the upstream license texts with redistributed fonts. No individual font license files were verified here. Self-hosting also avoids the site's browser making external Google Fonts requests.
- package-lock.json contains 182 package entries excluding the project root, all with license metadata: 157 MIT, 7 ISC, 3 Apache-2.0, 12 MPL-2.0 (Lightning CSS and platform binaries), 1 CC-BY-4.0 (caniuse-lite), 1 BSD-3-Clause, 1 0BSD. This is lockfile metadata, not a complete compliance assessment.
- Direct React, React DOM, Vite, Tailwind, Vercel Analytics, esbuild, TypeScript, Lucide and types packages: ordinary open-source dependency notices must be preserved as applicable. Lucide's actual installed LICENSE includes ISC and Feather-derived MIT notices. Lightning CSS MPL-2.0 and caniuse-lite CC-BY-4.0 need their applicable attribution/source/redistribution obligations checked; distinguish build-only code from browser-distributed material. Do not assume the lockfile alone satisfies notices.
- No root project LICENSE or dedicated third-party notices found in this snapshot. Do not add an open-source license for Stilltape's own code unless the owner chooses one. Create a third-party notices record with exact upstream license texts/versions and ensure applicable notices accompany the deployed bundle. Review prior contributed code rights separately.

## 3. Legal and privacy gates

- The public contact alias contact@stilltape.com forwards successfully per the user's test; confirm an appropriate reply-from setup that does not expose the private inbox.
- The Privacy Policy and Terms are approved preview drafts, not finalized legal documents. Confirm actual legal operator, applicable jurisdiction, legal contact details, age-related requirements, and rights granted to users for template/composite exports with qualified support. Do not publish private personal details unnecessarily.
- Source uses in-browser object URLs and canvas, with no exposed account or photo-upload flow. It mounts Vercel Analytics and loads external Google fonts. Validate production network behavior (including upload/edit/download), hosting and support email data, provider terms and retention. Vercel's stated Web Analytics defaults do not substitute for an actual configuration/transfer/consent review.
- Moroccan CNDP guidance describes notification and foreign-transfer formalities for sites processing personal data. Applicability to this operator/site and international visitors requires qualified review. Do not invent registration or authorization references.
- Check Stilltape and similar marks through OMPIC and relevant markets; the domain registration and a visual check do not establish clearance. Avoid implying affiliation with Polaroid/Fujifilm; change the editor image alt text “Polaroid filter preview” to “Instant photo filter preview”; internal implementation identifiers are lower priority.

## 4. Recommended work order

1. Before public launch: redesign the four camera mockups and high-similarity denim scene; ensure all previews and exports match (re-map corners/occlusion masks if geometry changes). Review other generated compositions and hero cameras for brand cues.
2. Record original generated source files/settings and provenance per asset; verify user's own source rights, and use fresh, distinctly composed imagery for anything uncertain.
3. Delete stale public files and unused legacy external image presets; self-host verified fonts; add appropriate third-party notices.
4. Ask a qualified legal professional/appropriate trusted adult to help confirm operator, export permissions, privacy requirements, and trademark availability. Resolve remaining items in legal-launch-checklist.md.
5. Rebuild and verify desktop/mobile Safari, all nine mockup previews + export, landing / guide pages and social metadata, legal links, and network requests. Publish only after approval and verification.

## Reference sources

- Moroccan copyright legislation: https://www.wipo.int/wipolex/en/legislation/details/19766
- CNDP site compliance: https://www.cndp.ma/conformite-des-sites-web/
- OMPIC trademark search: https://www.ompic.ma/fr/recherche-de-marque
- Google Fonts open-source overview: https://developers.google.com/fonts/
- Google Fonts privacy: https://developers.google.com/fonts/faq/privacy
- Unsplash license and additional depicted rights: https://unsplash.com/license and https://unsplash.com/terms
- OpenAI terms (if applicable to the generation records): https://openai.com/policies/terms-of-use/
- Vercel Analytics privacy and data: https://vercel.com/docs/analytics/privacy-policy

This report records review findings rather than certifying permissions. The application and production branch were intentionally left unchanged.
