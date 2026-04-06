import type { APIRoute } from 'astro';

import { getCheckoutIntentForViewerForLocals } from '../../lib/server/storefrontBackend';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export const GET: APIRoute = async ({ locals, request }) => {
  const intentId = new URL(request.url).searchParams.get('intentId')?.trim() ?? '';

  if (!intentId) {
    return json({ ok: false, error: 'Требуется intentId.' }, 400);
  }

  const order = await getCheckoutIntentForViewerForLocals(locals, intentId, {
    sessionId: locals.session.id,
    accountId: locals.account?.id,
  });

  if (!order) {
    return json({ ok: false, error: 'Заказ не найден.' }, 404);
  }

  return json({
    ok: true,
    order,
  });
};
