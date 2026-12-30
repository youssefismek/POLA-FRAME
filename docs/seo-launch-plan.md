# Stilltape SEO launch plan — December 27, 2026

## Keyword assignment update — December 30, 2026

Source: user-provided Google Keyword Planner export, United States, December 2025–November 2026. The 50 seed keywords have 46 reported estimates and four missing values. The export's rounded total of 82,400 includes overlapping search terms and is not predicted traffic. The Competition column measures advertiser competition, not organic ranking difficulty.

Keep all five existing indexable URLs, canonical URLs, tutorials, and editor workflows. No new landing pages during this iteration. Use the following clusters as editorial guidance, not a list of words to force into every page.

| URL | Primary keyword / search intent | Supporting keywords |
|---|---|---|
| / | Instant photo maker, polaroid filter (descriptive Polaroid-style reference only) | polaroid maker, polaroid maker online, polaroid photo maker, polaroid effect, polaroid frame online, instant photo filter, instant photo frame |
| /vintage-photo-filter/ | vintage photo filter | vintage photo filter online, vintage photo editor, retro photo filter, retro photo editor, retro photo maker, old camera filter, old photo effect, film photo editor, film photo filter, film camera filter, film grain filter online, 35mm film filter, analog photo filter, make photos look like film, make photos look vintage, disposable camera filter, disposable camera effect, aesthetic photo filter |
| /photo-mockups/ | photo mockup generator | polaroid template (only editable instant-print scene intent), polaroid mockup, polaroid mockup generator, photo mockup online, free photo mockup, realistic photo mockup, hand holding photo mockup |
| /birthday-photo-maker/ | birthday photo maker | birthday photo editor, birthday photo frame, birthday photo frame online, birthday balloon photo effect, birthday photo template, birthday photo ideas, aesthetic birthday photo |
| /editor/ | Stilltape photo editor (branded utility) | polaroid photo editor (style intent), aesthetic photo editor |
| Not actively targeted | free online photo editor (too broad) | picture frame mockup, vintage photo frames, aesthetic photo frames (ambiguous physical product intent) |

The homepage uses a descriptive Polaroid-style reference in its SEO title and explanatory FAQ; Stilltape remains the product name and the FAQ explicitly states independence. Guide pages retain distinct intent; the editor's title and heading identify the actual branded utility rather than competing with the vintage guide. Do not claim exact branded camera or film-stock emulation. No keyword meta tag or keyword stuffing.

Review Search Console impressions, clicks, CTR and actual queries by landing page after 28–30 days. Monitor whether the home page attracts relevant instant-print searches; separate competing or ambiguous intents only if real data supports it. Do not create additional landing pages in this iteration.

## Original search intent and page map (December 27 baseline; updated above)
English-language search results were sampled for photo frame makers, retro filters, instant-print mockups and birthday photo makers. These are qualitative candidates, not measured volumes or difficulty scores. The project does not have verified Keyword Planner/Search Console data in this environment.

| URL | Primary intent | Supporting terms | Destination |
|---|---|---|---|
| / | free instant photo frame maker online | retro instant print, vintage photo frame maker, handwritten photo caption | single photo editor |
| /vintage-photo-filter/ | vintage photo filter online | film effect, retro flash, grain, matte, black and white film | selected actual filter preset |
| /photo-mockups/ | instant photo mockup generator | realistic photo mockup, instant print template, camera and denim mockup | individual scene |
| /birthday-photo-maker/ | birthday photo maker | age balloon photo, birthday instant print, number balloon photo mockup | Birthday Balloons |
| /editor/ | Stilltape photo editor | branded utility navigation | actual editor |

The homepage remains the frame-maker page rather than creating a duplicate keyword landing page. Use generic instant-photo wording, avoiding third-party brand terms as target titles or implying affiliation. New pages explain distinct workflows, feature actual scene previews and link to relevant presets rather than simply repeating the same marketing text.

## Implemented
- Unique titles, descriptions, canonical URLs, OG and Twitter sharing metadata; meaningful visible headings and descriptive links.
- Static HTML content with no JS required to read guides. Shared lightweight CSS, existing WebP assets, explicit image dimensions; gallery imagery lazy-loaded below the fold. Homepage unused Caveat font request removed; editor preconnects existing font hosts.
- Valid JSON-LD WebSite and WebApplication on homepage, BreadcrumbList and WebPage on each guide. No invented ratings/reviews or promised rich-result eligibility. Removed FAQ markup (visible FAQ remains).
- Sitemap contains the five indexable URLs on www.stilltape.com. robots.txt allows crawling. Legal pages retain noindex while legal identity, asset and privacy reviews remain open.
- Query parameters choose real scene/filter IDs; unknown IDs fall back to defaults. Editor query variants canonicalize to /editor/.
- Vercel normally adds X-Robots-Tag: noindex to preview deployment URLs; confirm via response headers before release. No production domain or DNS changes made.
- Run npm run lint, npm run build and python3 scripts/check-seo.py.

## Production release checklist (manual/account access)
1. Resolve legal-launch-checklist.md and verify production domain www.stilltape.com including apex redirect, HTTPS, no unexpected canonical or noindex headers. Confirm preview has noindex. Check old domains and old paths for relevant redirects if still in use; don't redirect unrelated URLs or change DNS blindly.
2. Use Google Search Console: add a Domain property for stilltape.com and verify the supplied TXT record in Cloudflare (or confirm the existing property). Submit https://www.stilltape.com/sitemap.xml after production deployment. Inspect each indexable URL; check rendered HTML/canonical and request indexing if appropriate. No verification token is guessed.
3. Run PageSpeed Insights mobile and desktop for home, guide pages and editor after deployment. Record LCP, INP, CLS, and distinguish lab measurements from real-user data. Test actual mobile editor deep links (birthday, denim, one preset) and HD download. Evaluate real device memory and font-loading impact. No Lighthouse score or field data is claimed.
4. Check Rich Results Test and social link previews on public URLs. Confirm no missing images or 404s. Do not publish until the template/sample/hero usage rights are reviewed.
5. After indexing, review Search Console queries, impressions, CTR and pages at 28 days. Use actual data to select refinements and future guides; don't create near-duplicate doorway pages or mass keyword pages. Track organic clicks to editor and downloads only after privacy/analytics review.
6. Optionally claim Pinterest domain and submit Bing Webmaster Tools sitemap using account-owned verification. No external account settings were changed.
7. Review any real email reply and contact process (Cloudflare forwards incoming mail only; configure a suitable reply-from identity before public support).

## Sources consulted
- Google SEO starter guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Google canonicalization: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Google noindex guidance: https://developers.google.com/search/docs/crawling-indexing/block-indexing
- Google title links: https://developers.google.com/search/docs/appearance/title-link
- Vercel response headers: https://vercel.com/docs/headers/response-headers
- Example search-result competitors (intent validation only): https://flashette.com/tools/instant-photo-frame ; https://oldphotostudio.com/vintage-photo-filter/ ; https://www.pacdora.com/tools/photo-mockup ; https://photoboothstrip.org/birthday-photo-booth
