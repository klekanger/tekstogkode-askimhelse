---
status: accepted
date: 2026-12-03
---

# The site stays cookieless, so it has no consent banner

Norwegian law (ekomloven § 2-7 b) requires consent only for storage and tracking that is not strictly necessary. The public site sets none: fonts are self-hosted, analytics is cookieless (Vercel Web Analytics), the map is a static image linking to Google Maps, and booking happens on the providers' own sites. The only cookie is the draft-mode cookie, which is strictly necessary and set only for editors on the preview host. So we ship no consent banner, and `/personvern` lists exactly what is stored.

## Considered options

- **c15t now.** Rejected for launch. Its production modes need a consent backend, either Inth (hosted) or a self-hosted `@c15t/backend` with a SQL database. That is extra cost and upkeep, and a banner that asks every patient for consent to nothing.
- **A banner "to be safe".** Rejected: it adds friction and accessibility risk, and buys nothing legally.

## Consequences

- Anything that sets cookies or sends personal data to a third party breaks this decision. That includes the Google Maps or YouTube iframes, Google Fonts from Google's CDN, GA4, Meta Pixel, Google Ads tags and chat widgets. Don't add one without revisiting this ADR.
- If the clinic wants tracking or embeds, add c15t with Inth hosting (`ConsentScript` in the base layout's `<head>`, the banner before `</body>`, scripts loaded after consent), and supersede this ADR.
