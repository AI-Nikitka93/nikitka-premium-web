# Configuration

## Required For Local Development

| Variable | Required | Notes |
| --- | --- | --- |
| `SESSION_COOKIE_SECRET` | Yes | Must be at least 32 characters |

## Public URL Variables

| Variable | Required | Notes |
| --- | --- | --- |
| `SITE_URL` | Recommended | Canonical public origin |
| `WORKER_PUBLIC_URL` | Recommended | Workers.dev or other public Worker URL |

## Optional Integrations

| Variable | Purpose |
| --- | --- |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth sign-in |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth sign-in |
| `OPENROUTER_API_KEY` | Live AI concierge responses |
| `OPENROUTER_MODEL` | Primary OpenRouter model override |
| `OPENROUTER_FALLBACK_MODELS` | Fallback model list |
| `BOT_TOKEN` / `ADMIN_CHAT_ID` | Telegram order notifications |
| `BOT_TITLE` / `ADMIN_HANDLE` | Telegram naming and admin presentation |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Email login codes |
| `NEON_DATABASE_URL` / `DATABASE_URL` | Alternate database connection path used by some server utilities |

## Local File

Create `.dev.vars` from `.dev.vars.example`:

```powershell
Copy-Item ".dev.vars.example" ".dev.vars"
```

## Fallback Behavior

Without optional integrations:

- The concierge can fall back to grounded catalog recommendations
- OAuth buttons will not complete live sign-in
- Checkout intent can still store data without Telegram notification delivery
- Email sign-in can stay in preview-code mode during local development
