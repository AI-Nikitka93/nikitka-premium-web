# Contributing

Thanks for helping improve the NIKITKA PREMIUM demo storefront.

## Before You Start

- Read [README.md](README.md) for the product overview and quickstart
- Check the public guides in [docs/](docs)
- Open an issue before starting large refactors, new integrations, or deploy changes

## Local Setup

1. Install dependencies with `npm install`
2. Copy `.dev.vars.example` to `.dev.vars`
3. Set `SESSION_COOKIE_SECRET` to a 32+ character value
4. Start the app with `npm run dev`

Windows shortcuts are available through `install.bat` and `run.bat`.

## Recommended Checks

Run these before opening a pull request:

```bash
npm run check
npm run build
```

If you are validating Worker-style flows locally, also run:

```bash
python verify_install.py --base-url http://127.0.0.1:8787
```

## Change Expectations

- Keep the demo status honest. Do not market incomplete flows as production-ready.
- Prefer small, reviewable pull requests over broad mixed changes.
- Document new environment variables in [docs/configuration.md](docs/configuration.md).
- Update [README.md](README.md) when setup, deployment, or user-facing capabilities change.
- Keep internal strategy files in `docs/P*.md` intact unless the task is specifically about project-history maintenance.

## Pull Request Checklist

- Explain what changed and why
- Call out user-facing or deployment-facing risk
- List the commands you ran
- Add screenshots for README-facing UI changes when they help reviewers

## Commit Guidance

When creating commits for this repository, include the reason behind the change and the affected constraint surface. The preferred format is:

```text
<type>(<scope>): <what changed> -- <why>

Constraint: <constraint that shaped the change>
Rejected: <alternative> | <why it was rejected>
Directive: <guidance for future maintainers or agents>
Not-tested: <anything not verified>
```

## Reporting Problems

- Bugs and feature requests: use GitHub Issues
- Security problems: follow [SECURITY.md](SECURITY.md)
- General support and scope questions: see [SUPPORT.md](SUPPORT.md)
