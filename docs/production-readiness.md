# Stilltape — production readiness, December 27, 2026

**Status:** local technical release verification passed; public launch remains on hold until deployment/account and legal details are confirmed. No production branch, domain or DNS changes were made.

## Verified on the release candidate

- Fresh `npm ci`, TypeScript check, production build and SEO checks passed.
- All seven HTML routes, robots.txt, sitemap.xml and software notices returned HTTP 200 from the built local output. Unique page metadata, canonicals, structured data, index rules and deep links passed the SEO script.
- npm audit initially reported seven issues (one critical, four high, two moderate), all in the build dependency graph. Compatible updates with no forced major upgrades reduced the audit to zero reported vulnerabilities. Vite is now 6.4.6. This is not a security certification.
- Added basic Vercel response-header rules: MIME sniffing prevention, referrer policy, frame embedding prevention and restricted unused camera/microphone/geolocation permissions. Kept existing hashed-asset caching. Verify actual headers on the deployed preview; the local static server does not implement Vercel headers.
- Included installed license texts and version information for React, React DOM, scheduler, Lucide and Vercel Analytics under public/licenses/software/. Existing font license notices retained.
- Headless Chromium at desktop 1440×900 and mobile 375×667 tested against built static output. PNG, JPEG and WebP local selection and 1600px single-photo PNG export passed; corrupt PNG rejected without losing the prior image; double exposure and literal caption export passed. All nine mockups produced PNG downloads; individual slot replacement and mobile birthday age, balloon color, wall color, blur and legacy collage URL passed. No page-wide horizontal overflow across the seven routes at the mobile viewport.
- Tested upload/edit/download flows had no unexpected HTTP failures, JS exceptions, external requests or upload POSTs. Vercel Analytics endpoint is unavailable on the local server; deployed traffic and provider behavior must still be checked.
- axe-core reported no violations on the tested homepage, empty editor, editor fine-tune panel and birthday workspace states at the tested screen sizes. Not a full accessibility or real-device certification.
- Vercel GitHub status for preceding performance commit c27913fc6f7454e88d84ede9b2985a032dc2f05d was success. Verify the new release candidate preview separately.

## Before promoting to the public domain

- [ ] Confirm latest Vercel preview build and open all seven preview routes; check response headers and noindex behavior.
- [ ] On a real phone, confirm this updated build's upload, editing and PNG download in Safari; earlier mobile testing was approved by the operator. Check desktop Safari as available.
- [ ] The contact alias works per the operator's prior test. Confirm a project reply-from address that does not disclose the private inbox.
- [ ] The operator approved the legal drafts and reported reviewing the assets. However, Privacy Policy and Terms still explicitly contain draft and operator placeholders, and have noindex. Finalize the verified operator details, applicable requirements and template usage permissions with appropriate legal/guardian support rather than inventing them; review remaining items in legal-launch-checklist.md. Downloadability alone does not establish redistribution permission.
- [ ] Confirm deployed analytics behavior and privacy configuration (or disable optional analytics until reviewed). No external account settings were changed.
- [ ] Once authorized to release, promote the reviewed branch only, confirm www/apex redirect and HTTPS, fetch public sitemap/robots, and confirm canonical routes and no unexpected noindex. Review actual public network requests and PageSpeed results. Submit the sitemap in Search Console and check analytics separately.

## Reproduce local build checks

```sh
npm ci
npm audit
npm run lint
npm run build
python3 scripts/check-seo.py
npm run preview
```

References: https://docs.npmjs.com/cli/commands/npm-audit/ and https://vercel.com/docs/project-configuration/vercel-json .
