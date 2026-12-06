# Launch checklist

What is left before askimhelse.no can move from WordPress to the new site. The code is done (tasks 1–10). What remains is content the clinic has to decide or write (task 11) and the switch itself (task 12).

Items marked **(blocker)** must be done before the DNS switch. The rest can follow.

## 1. Deploy the latest Studio

Several PRs changed the schema (Forside, Behandling «Fag», Priser intro, map image), so Studio must be redeployed before anyone edits:

```sh
pnpm --filter studio deploy
```

Do **not** run the WordPress import again once the clinic has started editing. `--replace` overwrites their changes.

## 2. Content (task 11, in Studio on the `production` dataset)

### Innstillinger

- [ ] **(blocker)** Opening hours. Without them, the contact sections and the `MedicalClinic` data have no hours.
- [ ] Payment methods and cancellation policy (shown on Priser).
- [ ] Map image («Kartbilde»), for example from openstreetmap.org → Del → Bilde, around Rådhusgata 23, with the credit «© OpenStreetMap-bidragsytere». Until then, a box with the address shows.
- [ ] Default share image (1200×630) for links shared on Facebook and in messages.
- [ ] Clear the old «bookingLinks» field (Studio shows it as an unknown field: «Remove field», then publish).

### Behandlere (Ansatte)

- [ ] **(blocker)** Confirm each practitioner's booking link. Five of them share `osteopattorp.bestille.no`, carried over from the old site's one link per profession.
- [ ] **(blocker)** Gry and Marthe have private email addresses (Gmail and Outlook) that show on Kontakt oss and Kurs. Swap them for clinic addresses, or remove them.
- [ ] Confirm Mia's and Steve's titles.
- [ ] Write «Kort presentasjon» (max 300 characters) for each. Om oss shows the start of the full bio until then.
- [ ] Check that «Yrke» matches what each practitioner can be booked for. It decides where they show in «Bestill time».

### Behandlinger

- [ ] **(blocker)** Gruppetrening: set «Fag» = Trening, so «Bestill time» sends people to the course page instead of the osteopath group.
- [ ] **(blocker)** Pain Reprocessing Therapy: the text gives a private Gmail address and «Mer informasjon kommer». Rewrite it.
- [ ] A short description for every treatment. It's used on cards, in the page intro and in Google.
- [ ] Optional: an image and «Spørsmål og svar» per treatment. A FAQ gives the page an `FAQPage` in Google.

### Forside

- [ ] Small text above the heading, short points under the buttons, a note in the dark box and the course intro (all optional, empty now).
- [ ] Alt text on the hero image, or tick «Bildet er bare pynt».
- [ ] Who owns the clinic? The old home page and Om oss disagree (Emilie Sørlie).

### Priser

- [ ] Intro and short points (for example «Ingen henvisning nødvendig», «Omfattes ikke av frikortordningen»).
- [ ] Hypopressiv trening is listed under Naprapat. Move it to its own group, or keep it there on purpose.

### Om oss

- [ ] Founding year, the three «Slik jobber vi» points, and the recruitment box (all hidden until filled in).

### Kurs

- [ ] «Påmeldinger sendes til» per course, or the clinic's email in Innstillinger. Signups from the form go there (ADR 0005).
- [ ] Clear «Lenke til ekstern påmelding» on courses that should use the form. A link there replaces the form.
- [ ] Groups whose start date has passed are hidden automatically. Add the next groups.

### Symptomer

- [ ] Write the conditions («Symptomer» in Studio). Each needs an area, a short description and at least one treatment. Advice and warning signs should be checked by a practitioner.
- [ ] Fill in «Symptomer – side og visning» (heading, intro, text in the booking box).
- [ ] When the content is ready, switch on «Vis Symptomer på nettsiden». Until then, /symptomer answers 404 to visitors and is left out of the menu and the sitemap, but editors can see it in the preview. Can be done after launch.

### Sider

- [ ] **(blocker)** Personvern: read the default text on `/personvern`, or write the clinic's own page with the slug `personvern` (it replaces the default).
- [ ] «Timeplan»: keep it or drop it? It has older dates than Kurs. If it goes, delete the page and add a redirect `/timeplan` → `/kurs` in `frontend/vercel.json`.
- [ ] «Våre retningslinjer for informasjonskapsler»: already redirected to `/personvern`. Delete it from Studio.
- [ ] Is there still a «Massør»? The old booking link (`askimhelsemassor.bestille.no`) wasn't carried over.

### Images

- [ ] 9 images have no alt text (Studio warns on each).
- [ ] 27 unused images on the old site were not imported (list in `studio/migration/out/rapport.md`). Download any the clinic wants to keep before WordPress is shut down.

## 3. Before the switch (task 12)

- [ ] **(blocker)** Get WordPress admin access, a full backup, and control of the domain's DNS from the current provider.
- [ ] **(blocker)** Write down the current DNS records, **especially MX, SPF, DKIM and DMARC for email** (`post@askimhelse.no` and the practitioners' addresses). Moving the website must not move or break email.
- [ ] **(blocker)** Course signup email (ADR 0005):
  - an SMTP2GO account owned by the clinic, with its data processing agreement accepted
  - `askimhelse.no` verified as a sender domain: add SMTP2GO's SPF/DKIM records next to the existing email records, without touching MX
  - `SMTP2GO_API_KEY` and `SIGNUP_FROM_EMAIL` set in Vercel
  - a test signup sent through the production deployment
- [ ] Vercel → Project → Analytics → **Enable** Web Analytics, then redeploy. The site already loads the script on the public host (ADR 0003), and the Personvern default text describes it. A clinic-written Personvern page must cover it too.
- [ ] Run the `Preview checks` workflow (or `BASE_URL=… pnpm test` and Lighthouse) against the production deployment with real content.

## 4. The switch

1. In Vercel → Project → Domains: add `askimhelse.no` and `www.askimhelse.no`, with `www` redirecting to the apex (308).
2. Set `PUBLIC_SITE_URL=https://askimhelse.no` for Production (canonical URLs, sitemap, JSON-LD), and redeploy.
3. Sanity CORS: add `https://askimhelse.no` **without** credentials. Only the preview host needs credentials.

   ```sh
   cd studio && pnpm exec sanity cors add https://askimhelse.no
   ```

4. At the DNS provider: point the apex (A record) and `www` (CNAME) to Vercel as the domain page says. Leave the email records untouched. Lower the TTL a day ahead if you can.
5. Wait for Vercel's certificate, then check:

   ```sh
   curl -sI https://askimhelse.no/ | grep -i cache-control        # public, s-maxage=60 …
   curl -sI https://askimhelse.no/om-oss/ | grep -i location       # → /om-oss
   curl -sI https://askimhelse.no/vare-retningslinjer-for-informasjonskapsler | grep -i location   # → /personvern
   curl -s https://askimhelse.no/robots.txt                        # Allow + Sitemap
   curl -sI https://askimhelse.no/api/draft-mode/enable            # 404
   ```

6. Send a test email to `post@askimhelse.no` to confirm email still works.

## 5. After the switch

- [ ] Google Search Console: verify the domain (DNS TXT), submit `https://askimhelse.no/sitemap.xml`, and watch «Sider» for 404s over the next weeks.
- [ ] Check the Rich Results Test on the front page and a treatment page.
- [ ] Google Business Profile: website link, opening hours and booking link match the site.
- [ ] Facebook page: website link.
- [ ] Watch 404s in Vercel's logs for a week, and add redirects in `frontend/vercel.json` for old addresses that still get traffic.
- [ ] End the old hosting contract only after the backup is safe and email is confirmed.
