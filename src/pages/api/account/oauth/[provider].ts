import type { APIRoute } from 'astro';

import {
  ACCOUNT_COOKIE_NAME,
  createSignedAccountCookie,
  getAccountCookieOptions,
} from '../../../../lib/session/accountCookie';
import {
  createSignedOAuthStateCookie,
  getOAuthStateCookieOptions,
  OAUTH_STATE_COOKIE_NAME,
  verifyOAuthStateCookie,
} from '../../../../lib/session/oauthCookie';
import {
  buildOAuthAuthorizationUrl,
  exchangeOAuthCodeForProfile,
  isOAuthProvider,
} from '../../../../lib/server/oauth';
import { resolvePublicRequestUrl } from '../../../../lib/server/publicUrl';
import { resolveRuntimeSessionSecret } from '../../../../lib/server/sessionSecret';
import { resolveServerEnv } from '../../../../lib/server/serverEnv';
import { resolveOAuthAccountForLocals } from '../../../../lib/server/storefrontBackend';

function sanitizeReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return '/account';
  }

  return value;
}

function redirect(location: string, status = 302): Response {
  return new Response(null, {
    status,
    headers: {
      location,
    },
  });
}

function redirectToSignIn(requestUrl: string, message: string): Response {
  const url = new URL('/account/sign-in', requestUrl);
  url.searchParams.set('oauth_error', message);

  return redirect(url.toString());
}

async function resolveSigningSecret(locals: App.Locals): Promise<string> {
  const serverEnv = resolveServerEnv(locals);

  if (locals.runtime?.env?.SESSION) {
    return resolveRuntimeSessionSecret({
      SESSION: locals.runtime.env.SESSION,
      SESSION_COOKIE_SECRET: serverEnv.SESSION_COOKIE_SECRET,
    });
  }

  return serverEnv.SESSION_COOKIE_SECRET || 'static-build-session-secret-0123456789abcdef';
}

export const GET: APIRoute = async ({ params, request, locals, cookies }) => {
  const provider = params.provider;

  if (!isOAuthProvider(provider)) {
    return new Response('Unsupported OAuth provider.', { status: 404 });
  }

  const serverEnv = resolveServerEnv(locals);
  const publicRequestUrl = resolvePublicRequestUrl(request, serverEnv);
  const url = new URL(publicRequestUrl);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const providerError = url.searchParams.get('error');
  const signingSecret = await resolveSigningSecret(locals);

  if (!code) {
    try {
      const stateToken = crypto.randomUUID();
      const nonce = crypto.randomUUID();
      const returnTo = sanitizeReturnTo(url.searchParams.get('next'));
      const cookie = await createSignedOAuthStateCookie(signingSecret, {
        provider,
        state: stateToken,
        returnTo,
        nonce,
      });

      cookies.set(OAUTH_STATE_COOKIE_NAME, cookie.cookieValue, getOAuthStateCookieOptions(publicRequestUrl));

      return redirect(buildOAuthAuthorizationUrl(provider, serverEnv, publicRequestUrl, stateToken, nonce));
    } catch (error) {
      return redirectToSignIn(
        publicRequestUrl,
        error instanceof Error ? error.message : 'Не удалось начать вход через провайдера.',
      );
    }
  }

  if (providerError) {
    cookies.delete(OAUTH_STATE_COOKIE_NAME, getOAuthStateCookieOptions(publicRequestUrl));
    return redirectToSignIn(publicRequestUrl, 'Авторизация была отменена на стороне провайдера.');
  }

  const oauthCookie = cookies.get(OAUTH_STATE_COOKIE_NAME)?.value ?? null;
  const verification = await verifyOAuthStateCookie(oauthCookie, signingSecret);
  cookies.delete(OAUTH_STATE_COOKIE_NAME, getOAuthStateCookieOptions(publicRequestUrl));

  if (!verification.valid || !verification.payload || verification.payload.provider !== provider || verification.payload.state !== state) {
    return redirectToSignIn(publicRequestUrl, 'Сессия входа устарела. Попробуйте еще раз.');
  }

  try {
    const profile = await exchangeOAuthCodeForProfile(provider, serverEnv, publicRequestUrl, code);
    const result = await resolveOAuthAccountForLocals(locals, {
      provider: profile.provider,
      providerUserId: profile.providerUserId,
      email: profile.email,
      emailVerified: profile.emailVerified,
      fullName: profile.fullName,
      sessionId: locals.session.id,
    });
    const accountCookie = await createSignedAccountCookie(result.account.id, signingSecret);

    cookies.set(ACCOUNT_COOKIE_NAME, accountCookie.cookieValue, getAccountCookieOptions(publicRequestUrl));

    return redirect(new URL(verification.payload.returnTo, publicRequestUrl).toString());
  } catch (error) {
    return redirectToSignIn(
      publicRequestUrl,
      error instanceof Error ? error.message : 'Не удалось завершить вход через провайдера.',
    );
  }
};
