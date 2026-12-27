# Stilltape SEO launch plan — December 27, 2026

## Search intent and page map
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
