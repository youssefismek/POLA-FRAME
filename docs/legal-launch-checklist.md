# Legal launch checklist — Stilltape
The two legal pages are deliberately preview drafts and carry noindex until finalized. These are not a determination of legal compliance.

## Blocking items
- [ ] Confirm the responsible operator's legal identity and jurisdiction, with appropriate guardian/legal support if required.
- [x] Configure and test contact@stilltape.com via Cloudflare Email Routing. The operator confirmed receipt of a test email on December 27, 2026. Added the address to both legal pages and the homepage footer.
- [ ] Configure or verify a suitable reply-from address before handling public support messages, so the private destination address is not disclosed.
- [ ] Review the applicability of Moroccan Law 09-08 with the CNDP or a qualified professional. Confirm any required declaration/authorization and its reference, especially foreign hosting/data transfers. Do not invent a CNDP number.
- [ ] Verify hosting/analytics log data, retention, provider terms, international transfers, and lawful basis. Decide whether to disable or implement consent for optional analytics before launch. The current editor mounts Vercel Analytics.
- [x] Self-host all eleven existing font families from pinned Fontsource packages; preserve and publish the license texts under public/licenses/fonts/.
- [ ] Review remaining third-party code and asset license obligations.
- [ ] Review whether international privacy and consumer laws apply (including GDPR where applicable). Confirm age-related requirements, privacy rights, commercial-use permissions and the operator's terms.
- [ ] Audit ownership/permission for sample photographs, generated mockup backgrounds, hero artwork, typography, and visible third-party branding. Document asset provenance and clarify permitted export uses. No verified clearance is claimed by these draft terms.
- [ ] Finalize draft notices and dates, add verified legal operator/registration details and remove noindex only after approval. Update sitemap and metadata during the SEO pass.
- [ ] Test legal links on the deployed preview and review on a real mobile device before production release.

## Implementation facts (checked in source)
- Local image opening uses browser object URLs and canvas; editor output is downloaded as PNG.
- No user accounts/payments, app-level image upload or persistent photo library in the current exposed modes.
- The editor imports @vercel/analytics/react; its production dashboard settings/retention are not verified here.
- Fonts are bundled locally via Fontsource; browser font requests are same-origin. Cloudflare handles DNS and incoming email forwarding to a Gmail inbox; Vercel hosts the site.
- Legacy collage presets and their Unsplash URLs were removed; the public editor exposes single photo and current local photo mockups only.

## Official references
- Moroccan CNDP website compliance: https://www.cndp.ma/conformite-des-sites-web/
- Moroccan CNDP personal data: https://www.cndp.ma/traitement-des-donnees-personnelles-au-maroc/
- Vercel Analytics privacy: https://vercel.com/docs/analytics/privacy-policy
- Google Fonts privacy: https://developers.google.com/fonts/faq/privacy
