import type { ServerEnv } from './serverEnv';

function readProcessEnv(): Record<string, string | undefined> | undefined {
  return (globalThis as typeof globalThis & {
    process?: {
      env?: Record<string, string | undefined>;
    };
  }).process?.env;
}

function normalizeOrigin(value: string | undefined | null): string | null {
  const raw = value?.trim();

  if (!raw) {
    return null;
  }

  const withProtocol = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;

  try {
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

export function isLocalHostname(hostname: string): boolean {
  return hostname === '127.0.0.1' || hostname === 'localhost';
}

export function isLocalRequestUrl(requestUrl: string): boolean {
  try {
    return isLocalHostname(new URL(requestUrl).hostname);
  } catch {
    return false;
  }
}

function getForwardedOrigin(request: Request): string | null {
  const hostHeader = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const protoHeader = request.headers.get('x-forwarded-proto');

  if (!hostHeader) {
    return null;
  }

  const host = hostHeader.split(',')[0]?.trim();
  const proto =
    protoHeader?.split(',')[0]?.trim() ||
    new URL(request.url).protocol.replace(/:$/u, '') ||
    'https';

  if (!host) {
    return null;
  }

  return normalizeOrigin(`${proto}://${host}`);
}

function getEnvironmentOrigin(env?: ServerEnv): string | null {
  return (
    normalizeOrigin(env?.SITE_URL) ||
    normalizeOrigin(env?.WORKER_PUBLIC_URL) ||
    normalizeOrigin(readProcessEnv()?.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeOrigin(readProcessEnv()?.VERCEL_URL)
  );
}

export function resolvePublicRequestUrl(request: Request, env?: ServerEnv): string {
  const requestUrl = new URL(request.url);
  const forwardedOrigin = getForwardedOrigin(request);
  const environmentOrigin = getEnvironmentOrigin(env);
  const preferredOrigin =
    forwardedOrigin ||
    (isLocalHostname(requestUrl.hostname) ? environmentOrigin : null) ||
    requestUrl.origin;

  return new URL(`${requestUrl.pathname}${requestUrl.search}${requestUrl.hash}`, preferredOrigin).toString();
}
