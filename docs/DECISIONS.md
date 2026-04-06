# DECISIONS

## 2026-03-07 | Technical Architect

### Decision 1

- Title: `Astro Pages storefront uses Service Binding to existing Commerce Worker`
- Status: accepted
- Why:
  - keeps commerce logic in one place,
  - avoids browser-facing internal Worker contracts,
  - reduces migration cost from Pages to Workers.

### Decision 2

- Title: `Guest web identity uses signed HTTP-only cookie plus D1-backed session tables`
- Status: accepted
- Why:
  - SSR-compatible,
  - safer than localStorage,
  - does not require breaking Telegram-centric bot schema.

### Decision 3

- Title: `SSR-first pages with narrow React islands`
- Status: accepted
- Why:
  - protects SEO and performance,
  - limits hydration cost,
  - matches Astro strengths and P-10 strategy.
