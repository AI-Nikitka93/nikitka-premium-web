export interface ServerEnv {
  NEON_DATABASE_URL?: string;
  DATABASE_URL?: string;
  SESSION_COOKIE_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  OPENROUTER_FALLBACK_MODELS?: string;
  BOT_TOKEN?: string;
  BOT_TITLE?: string;
  ADMIN_CHAT_ID?: string;
  ADMIN_HANDLE?: string;
  WORKER_PUBLIC_URL?: string;
  SITE_URL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
}

function readProcessEnv(): ServerEnv {
  const processEnv = (globalThis as typeof globalThis & {
    process?: {
      env?: Record<string, string | undefined>;
    };
  }).process?.env;

  return {
    NEON_DATABASE_URL: processEnv?.NEON_DATABASE_URL,
    DATABASE_URL: processEnv?.DATABASE_URL,
    SESSION_COOKIE_SECRET: processEnv?.SESSION_COOKIE_SECRET,
    GOOGLE_CLIENT_ID: processEnv?.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: processEnv?.GOOGLE_CLIENT_SECRET,
    GITHUB_CLIENT_ID: processEnv?.GITHUB_CLIENT_ID,
    GITHUB_CLIENT_SECRET: processEnv?.GITHUB_CLIENT_SECRET,
    OPENROUTER_API_KEY: processEnv?.OPENROUTER_API_KEY,
    OPENROUTER_MODEL: processEnv?.OPENROUTER_MODEL,
    OPENROUTER_FALLBACK_MODELS: processEnv?.OPENROUTER_FALLBACK_MODELS,
    BOT_TOKEN: processEnv?.BOT_TOKEN,
    BOT_TITLE: processEnv?.BOT_TITLE,
    ADMIN_CHAT_ID: processEnv?.ADMIN_CHAT_ID,
    ADMIN_HANDLE: processEnv?.ADMIN_HANDLE,
    WORKER_PUBLIC_URL: processEnv?.WORKER_PUBLIC_URL,
    SITE_URL: processEnv?.SITE_URL,
    RESEND_API_KEY: processEnv?.RESEND_API_KEY,
    RESEND_FROM_EMAIL: processEnv?.RESEND_FROM_EMAIL,
  };
}

export function resolveServerEnv(locals?: App.Locals | null): ServerEnv {
  return {
    ...readProcessEnv(),
    ...(locals?.runtime?.env ?? {}),
  };
}

export function getNeonDatabaseUrl(locals?: App.Locals | null): string | null {
  const env = resolveServerEnv(locals);
  const connectionString = env.NEON_DATABASE_URL?.trim() || env.DATABASE_URL?.trim();

  return connectionString || null;
}
