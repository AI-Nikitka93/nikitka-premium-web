# Architecture

## Overview

NIKITKA PREMIUM is an Astro storefront with React islands on the client and Cloudflare Worker-compatible server logic on the backend.

## Main Layers

- `src/pages/`: route definitions for storefront pages and API endpoints
- `src/components/astro/`: server-rendered presentation components
- `src/components/react/`: interactive islands for cart, account, concierge, and product interactions
- `src/lib/server/`: Worker-side business logic for catalog, account, checkout, and integrations
- `src/store/`: client state for cart, favorites, and concierge state
- `db/`: D1 schema and seed SQL

## Runtime Shape

```text
Browser
  -> Astro routes and React islands
  -> Astro API endpoints
  -> Worker-side business logic
  -> Cloudflare D1 / KV / optional external integrations
```

## Product Surfaces

- `Storefront`: landing page, catalog, and PDPs
- `Cart and checkout intent`: collects purchase intent and stores it in D1
- `Account`: passwordless sign-in, orders, bonuses, and profile
- `Concierge`: grounded assistant that can use OpenRouter when configured
- `Telegram`: bot and mini app touchpoints linked from the storefront experience

## Data Notes

- Catalog data can be served from D1 when available
- The app seeds the catalog for fresh environments
- Some flows have local fallback behavior for demo use when optional integrations are absent
