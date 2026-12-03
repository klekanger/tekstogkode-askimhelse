---
status: accepted
date: 2026-12-03
---

# Booking stays in the external systems, linked per practitioner

The practitioners already take bookings in bestille.no (one subdomain per business) and EasyPractice. We don't build booking or embed their widgets. Each practitioner's own booking URL is stored on the `employee` document (`bookingUrl`). The «Bestill time» chooser asks for a profession and then a practitioner, and links out. The old site-wide list of booking links (`siteSettings.bookingLinks`) is removed once every visible practitioner has a `bookingUrl`.

## Considered options

- **One booking link per profession** (as on the WordPress site). Rejected: the old dropdown had duplicate URLs and a «Massør» link with no practitioner behind it. Links per practitioner stay correct when staff change.
- **Embedding the booking widgets.** Rejected: third-party iframes set cookies (see ADR 0003), and they are hard to make accessible.

## Consequences

- `bookingUrl` is required for visible practitioners. A new practitioner is bookable as soon as their document is published.
- Booking links name their destination («bestille.no, åpnes i ny fane»), because the visitor leaves the site.
- We can't track booking conversions on our side, and that's accepted.
