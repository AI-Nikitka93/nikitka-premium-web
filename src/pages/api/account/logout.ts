import type { APIRoute } from 'astro';

import {
  ACCOUNT_COOKIE_NAME,
  getAccountCookieOptions,
} from '../../../lib/session/accountCookie';
import { resolvePublicRequestUrl } from '../../../lib/server/publicUrl';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export const POST: APIRoute = async ({ cookies, request }) => {
  const publicRequestUrl = resolvePublicRequestUrl(request);
  cookies.delete(ACCOUNT_COOKIE_NAME, getAccountCookieOptions(publicRequestUrl));

  return json({
    ok: true,
  });
};
