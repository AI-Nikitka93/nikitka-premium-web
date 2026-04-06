# Troubleshooting

## `SESSION_COOKIE_SECRET` Is Missing

Set `SESSION_COOKIE_SECRET` in `.dev.vars` with a value that is at least 32 characters long.

## Cloudflare Authentication Error `10000`

Your `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` do not match the account that owns the Worker resources.

## Worker Error `10007`

The deploy is targeting the wrong Cloudflare account or a missing Worker name. Re-check the target account and resource ownership.

## OAuth Buttons Show A Configuration Error

The relevant client ID and client secret are missing for the provider you tried to use.

## Concierge Is In Fallback Mode

`OPENROUTER_API_KEY` is missing, invalid, or blocked. The demo can still return grounded catalog guidance without live model calls.

## Telegram Notifications Are Not Delivered

Check `BOT_TOKEN`, `ADMIN_CHAT_ID`, `SITE_URL`, and `WORKER_PUBLIC_URL`. Checkout intent storage can still succeed even if Telegram delivery fails.

## Email Sign-In Does Not Send Real Email

Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. In local development, preview-code mode may still be used intentionally.
