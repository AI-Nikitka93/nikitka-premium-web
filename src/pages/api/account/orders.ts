import type { APIRoute } from 'astro';

import { getAccountOrdersForLocals } from '../../../lib/server/storefrontBackend';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.account) {
    return json({ ok: false, error: 'Требуется вход.' }, 401);
  }

  const orders = await getAccountOrdersForLocals(locals, locals.account.id);

  return json({
    ok: true,
    account: locals.account,
    orders,
  });
};
