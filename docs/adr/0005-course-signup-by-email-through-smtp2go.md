---
status: accepted
date: 2026-12-05
---

# Course signups are sent by email through SMTP2GO, and stored nowhere

People sign up for a course with a form on `/kurs`. The form posts to `/kurs/pamelding`. The server reads the course from Sanity, checks the chosen group, and sends two plain-text emails through SMTP2GO's HTTP API: one to the clinic, with `Reply-To` set to the participant, and a confirmation to the participant, with `Reply-To` set to the clinic. A group marked full takes waitlist signups. Nothing is written to Sanity, a database or logs. The clinic's inbox is the only copy.

This is not booking. ADR 0004 still holds for treatments. A course can still link to an outside signup system: when its «Lenke til ekstern påmelding» is set, the page shows that link instead of the form.

## Considered options

- **Amazon SES with nodemailer.** Rejected. It is cheap but not free. It needs an AWS account with a payment card, a request to leave the sandbox, and IAM keys to look after. That is too much to maintain for a small clinic.
- **SMTP through nodemailer** (SMTP2GO or SES as the server). Rejected: an SMTP handshake on every serverless call, plus a dependency, where a single `fetch` does the job.
- **Storing signups in Sanity**, so the clinic sees a list in Studio. Rejected: the dataset can be read through the public API, so participants' names and phone numbers would be readable by anyone. A private dataset could fix that, but it is more to set up and maintain.
- **Astro Actions with form submission.** Rejected. It passes the result to the next page in a cookie, after a redirect. The public pages are cached on Vercel's CDN without regard to cookies (ADR 0002), so the visitor could get the cached page without the result. A page that handles the POST itself needs no cookie and no redirect.
- **reCAPTCHA or Cloudflare Turnstile against spam.** Rejected: both load third-party scripts (ADR 0003). A hidden honeypot field is used instead. A bot that fills it in gets a fake «takk», and nothing is sent.

## Consequences

- **Free.** SMTP2GO's free plan, at no cost and with no card, covers a clinic's course volume of two emails per signup. If its limits or terms change, only `sendEmail` in `frontend/src/lib/course-signup.ts` needs to change.
- **SMTP2GO account.** The clinic should own it, so it survives a change of web developer. It needs:
  - The sender domain (`askimhelse.no`) verified with SMTP2GO's SPF/DKIM records. They are added alongside the existing email records, without touching MX.
  - SMTP2GO's data processing agreement, accepted by the clinic.
- **Environment variables** in Vercel: `SMTP2GO_API_KEY` (sensitive) and `SIGNUP_FROM_EMAIL`, for example `Askim Helse <pamelding@askimhelse.no>`. Without them, development logs the emails and production answers with an error that tells people to call or email.
- **Who receives signups.** The course's «Påmeldinger sendes til», falling back to the clinic's email in Innstillinger. It should be a clinic address, not a practitioner's private one.
- **Not stored.** There is no list of participants except the emails. Group size and «Fullbooket» are kept up to date by hand in Studio.
- **Personal data.** The form collects name, email and phone, plus an optional note. The note's help text asks people not to write health information. `/personvern` describes the signup and SMTP2GO.
- **Spam and abuse.** The confirmation goes to whatever address is typed in, so it contains no free text from the form, and it can't be used to send someone else a message. Astro's origin check rejects posts from other sites. If spam gets through anyway, the next step is rate limiting per IP, not a CAPTCHA.
