import type { APIRoute } from 'astro';

import {
  ACCOUNT_COOKIE_NAME,
  getAccountCookieOptions,
  createSignedAccountCookie,
} from '../../../lib/session/accountCookie';
import {
  normalizeAccountEmail,
  verifyLoginCodeForLocals,
} from '../../../lib/server/storefrontBackend';
import { resolvePublicRequestUrl } from '../../../lib/server/publicUrl';
import { resolveRuntimeSessionSecret } from '../../../lib/server/sessionSecret';
import { resolveServerEnv } from '../../../lib/server/serverEnv';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  try {
    const serverEnv = resolveServerEnv(locals);
    const publicRequestUrl = resolvePublicRequestUrl(request, serverEnv);
    const body = (await request.json()) as {
      email?: string;
      code?: string;
      fullName?: string;
    };
    const email = typeof body.email === 'string' ? normalizeAccountEmail(body.email) : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';

    if (!email || !email.includes('@')) {
      return json({ ok: false, error: 'Введите корректный email.' }, 400);
    }

    if (!code || code.length < 4) {
      return json({ ok: false, error: 'Введите код из письма.' }, 400);
    }

    const result = await verifyLoginCodeForLocals(locals, {
      email,
      code,
      fullName,
      sessionId: locals.session.id,
    });
    const sessionSecret = locals.runtime?.env?.SESSION
      ? await resolveRuntimeSessionSecret({
          SESSION: locals.runtime.env.SESSION,
          SESSION_COOKIE_SECRET: serverEnv.SESSION_COOKIE_SECRET,
        })
      : serverEnv.SESSION_COOKIE_SECRET || 'static-build-session-secret-0123456789abcdef';
    const signedCookie = await createSignedAccountCookie(result.account.id, sessionSecret);

    cookies.set(ACCOUNT_COOKIE_NAME, signedCookie.cookieValue, getAccountCookieOptions(publicRequestUrl));

    return json({
      ok: true,
      created: result.created,
      account: result.account,
    });
  } catch (error) {
    return json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Не удалось подтвердить вход.',
      },
      400,
    );
  }
};
