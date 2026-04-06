# Deployment

## Default Target

The default target is Cloudflare Workers using the config in `wrangler.jsonc`.

## Required Secrets For GitHub Actions

Add these repository secrets before relying on `.github/workflows/deploy.yml`:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The Cloudflare token, Worker, D1 database, and KV namespace must belong to the same Cloudflare account.

## Manual Deploy

```bash
npm install
npm run build
npm run deploy
```

## Workflow Summary

The deploy workflow currently:

1. Checks out the repository
2. Installs Node.js 20
3. Runs `npm ci`
4. Runs `npm run check`
5. Runs `npm run build`
6. Runs `npx wrangler deploy`

## Production Secrets And Variables

Set Worker secrets with Wrangler when needed:

```bash
npx wrangler secret put SESSION_COOKIE_SECRET
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npx wrangler secret put BOT_TOKEN
npx wrangler secret put ADMIN_CHAT_ID
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put RESEND_FROM_EMAIL
```

Non-secret public variables such as `SITE_URL` and `WORKER_PUBLIC_URL` can be set in Cloudflare Worker settings.
