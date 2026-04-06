import type { APIRoute } from 'astro';

import { getAccountDashboardForLocals } from '../../../lib/server/storefrontBackend';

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

  const dashboard = await getAccountDashboardForLocals(locals, locals.account.id);

  if (!dashboard) {
    return json({ ok: false, error: 'Кабинет не найден.' }, 404);
  }

  return json({
    ok: true,
    dashboard,
  });
};
