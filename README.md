# NIKITKA PREMIUM

Portfolio storefront for a Belarus Heritage fashion concept, built with Astro and deployed to Cloudflare Workers.

This is a solo-built, AI-assisted companion web project for the `NIKITKA PREMIUM` Telegram bot and Mini App ecosystem.

This repository packages a demo commerce surface with a catalog, product pages, cart flow, account area, and an AI-powered concierge. It is intentionally presented as a demo project, not as a live production store.

![NIKITKA PREMIUM storefront preview](docs/assets/storefront-home.png)

## Quick Links

- Live storefront: <https://nikitka-premium-web.aiartbora.workers.dev>
- Companion Telegram bot repo: <https://github.com/AI-Nikitka93/nikitka-premium>
- Bot demo: <https://t.me/botikovodlj_bot>

## What This Repo Includes

- A landing page, catalog, and product detail pages for a curated Belarus Heritage collection
- React islands for cart, favorites, account, and concierge interactions
- Cloudflare Worker runtime with D1-backed catalog and checkout intent storage
- Optional integrations for OpenRouter, Telegram notifications, OAuth sign-in, and Resend email codes
- A GitHub Actions deploy workflow for `main`

## What This Demonstrates

This repository is meant to show that I can:

- build a polished storefront as a separate product surface around the same brand system
- move quickly in a new stack and connect Astro, React islands, Cloudflare, and D1
- use AI as an implementation accelerator while keeping product direction and engineering decisions under my control
- package a second companion project as part of one coherent portfolio story

## Project Status

- Demo status: portfolio-ready demo, not a live storefront
- Runtime: Astro server output on Cloudflare Workers
- Data path: Cloudflare D1, with local fallback behavior for some flows
- Automation: `.github/workflows/deploy.yml` deploys on pushes to `main`

## Quickstart

### 1. Install dependencies

```bash
npm install
```

On Windows, you can also use:

```powershell
.\install.bat
```

### 2. Create local environment variables

```powershell
Copy-Item ".dev.vars.example" ".dev.vars"
```

Set at least:

- `SESSION_COOKIE_SECRET` to a random value with 32 or more characters

### 3. Start the local app

```bash
npm run dev
```

On Windows, this shortcut also works:

```powershell
.\run.bat
```

The local app is usually available at `http://localhost:4321`.

## Validate The Demo

Useful commands:

```bash
npm run check
npm run build
npm run cf:typegen
npm run db:init:local
npm run db:seed:local
```

To run the fuller local verification script against a Worker-style local server:

```bash
python verify_install.py --base-url http://127.0.0.1:8787
```

## Feature Map

- `Storefront`: home page, category browsing, and curated product detail pages
- `Checkout intent`: captures a cart submission and stores it in D1
- `Account area`: passwordless email-code sign-in, orders, profile, and loyalty balance
- `AI concierge`: grounded product assistant with OpenRouter fallback logic
- `Telegram surfaces`: bot and mini app links are represented in the experience and runtime integrations

## Docs

- [Getting started](docs/getting-started.md)
- [Architecture](docs/architecture.md)
- [Configuration](docs/configuration.md)
- [Deployment](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)

The existing `docs/P*.md`, `docs/STATE.md`, and related files are kept as project working notes and historical implementation context.

## Related Project

- Telegram bot and Mini App backend repo: <https://github.com/AI-Nikitka93/nikitka-premium>

## Repository Structure

```text
.
|-- src/                 Astro pages, islands, and server code
|-- public/              Static assets and product media
|-- db/                  D1 schema and seed SQL
|-- docs/                Public guides plus internal project notes
|-- scripts/             Project helpers
`-- .github/workflows/   GitHub Actions deployment workflow
```

## Deployment

The default deployment target is Cloudflare Workers.

1. Build the app with `npm run build`
2. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to GitHub Actions secrets
3. Push to `main` or run the `Deploy` workflow manually

More detail lives in [docs/deployment.md](docs/deployment.md).

## Contributing

Contribution guidance lives in [CONTRIBUTING.md](CONTRIBUTING.md). Please read it before opening large feature PRs or changing deployment behavior.

## Support

Support and usage boundaries are documented in [SUPPORT.md](SUPPORT.md).

## Security

Please do not report vulnerabilities in public issues. See [SECURITY.md](SECURITY.md).

## License

This repository is currently distributed under a review-only, all-rights-reserved posture. See [LICENSE](LICENSE).
