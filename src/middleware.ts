import { defineMiddleware } from 'astro:middleware';

import {
  ACCOUNT_COOKIE_NAME,
  getAccountCookieOptions,
  verifyAccountCookie,
} from './lib/session/accountCookie';
import {
  createSignedSessionCookie,
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  verifySessionCookie,
} from './lib/session/cookie';
import { resolveAccountByIdForLocals } from './lib/server/storefrontBackend';
import { resolvePublicRequestUrl } from './lib/server/publicUrl';
import { resolveServerEnv } from './lib/server/serverEnv';
import { resolveRuntimeSessionSecret } from './lib/server/sessionSecret';

function readSecretFromProcess(): string | undefined {
  const processEnv = (globalThis as typeof globalThis & {
    process?: {
      env?: Record<string, string | undefined>;
    };
  }).process?.env;

  return processEnv?.SESSION_COOKIE_SECRET;
}

async function resolveSessionSecret(locals: App.Locals): Promise<string> {
  const secret =
    locals.runtime?.env?.SESSION_COOKIE_SECRET ??
    import.meta.env.SESSION_COOKIE_SECRET ??
    readSecretFromProcess();

  if (secret) {
    return secret;
  }

  if (!locals.runtime?.env?.SESSION) {
    return 'static-build-session-secret-0123456789abcdef';
  }

  if (!locals.runtime?.env) {
    throw new Error(
      'SESSION_COOKIE_SECRET is missing and SESSION KV binding is unavailable. Define a secret or enable the SESSION binding.',
    );
  }

  return resolveRuntimeSessionSecret(locals.runtime.env);
}

async function createBufferedAssetResponse(request: Request, response: Response): Promise<Response> {
  const headers = new Headers();

  for (const [key, value] of response.headers.entries()) {
    const normalizedKey = key.toLowerCase();

    if (
      normalizedKey === 'connection' ||
      normalizedKey === 'content-length' ||
      normalizedKey === 'keep-alive' ||
      normalizedKey === 'nel' ||
      normalizedKey === 'report-to' ||
      normalizedKey === 'server' ||
      normalizedKey === 'transfer-encoding' ||
      normalizedKey.startsWith('cf-')
    ) {
      continue;
    }

    headers.set(key, value);
  }

  if (request.method === 'HEAD') {
    return new Response(null, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  const body = await response.arrayBuffer();
  headers.set('content-length', String(body.byteLength));

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const isAssetCandidate =
    (context.request.method === 'GET' || context.request.method === 'HEAD') &&
    !new URL(context.request.url).pathname.startsWith('/api/');

  if (isAssetCandidate && context.locals.runtime?.env?.ASSETS) {
    const assetResponse = await context.locals.runtime.env.ASSETS.fetch(context.request);

    if (assetResponse.status !== 404) {
      return createBufferedAssetResponse(context.request, assetResponse);
    }
  }

  if (context.isPrerendered) {
    context.locals.session = {
      id: 'prerender-session',
      isNew: false,
      wasInvalid: false,
      cookieName: SESSION_COOKIE_NAME,
    };
    context.locals.account = null;

    return next();
  }

  const secret = await resolveSessionSecret(context.locals);
  const publicRequestUrl = resolvePublicRequestUrl(context.request, resolveServerEnv(context.locals));
  const sessionCookieOptions = getSessionCookieOptions(publicRequestUrl);
  const accountCookieOptions = getAccountCookieOptions(publicRequestUrl);
  const existingCookie = context.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
  const verification = await verifySessionCookie(existingCookie, secret);

  let sessionId = verification.sessionId;
  let isNew = false;
  let wasInvalid = false;

  if (!verification.valid || !sessionId) {
    const signedCookie = await createSignedSessionCookie(secret);

    sessionId = signedCookie.sessionId;
    isNew = true;
    wasInvalid = existingCookie !== null;

    context.cookies.set(SESSION_COOKIE_NAME, signedCookie.cookieValue, sessionCookieOptions);
  }

  context.locals.session = {
    id: sessionId,
    isNew,
    wasInvalid,
    cookieName: SESSION_COOKIE_NAME,
  };

  const accountCookie = context.cookies.get(ACCOUNT_COOKIE_NAME)?.value ?? null;
  const accountVerification = await verifyAccountCookie(accountCookie, secret);
  const account =
    accountVerification.valid && accountVerification.accountId
      ? await resolveAccountByIdForLocals(context.locals, accountVerification.accountId)
      : null;

  if (accountCookie && !account) {
    context.cookies.delete(ACCOUNT_COOKIE_NAME, accountCookieOptions);
  }

  context.locals.account = account
    ? {
        ...account,
        cookieName: ACCOUNT_COOKIE_NAME,
      }
    : null;

  return next();
});
