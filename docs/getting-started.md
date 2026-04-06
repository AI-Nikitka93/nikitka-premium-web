# Getting Started

## Prerequisites

- Node.js 20 or newer
- npm
- Python 3 if you want to run `verify_install.py`

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local environment variables:

   ```powershell
   Copy-Item ".dev.vars.example" ".dev.vars"
   ```

3. Set a secure local secret:

   ```text
   SESSION_COOKIE_SECRET="replace-with-a-random-32-plus-char-secret"
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## Windows Shortcuts

- `install.bat` installs dependencies and syncs Astro
- `run.bat` starts local development with a fallback local secret when needed

## First Things To Check

After startup, verify these routes:

- `/`
- `/catalog`
- `/product/belarus-ornament-core-tee`
- `/account/sign-in`

## Validation Commands

```bash
npm run check
npm run build
```

For a fuller local verification against a Worker-style server:

```bash
python verify_install.py --base-url http://127.0.0.1:8787
```
