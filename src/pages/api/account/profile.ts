import type { APIRoute } from 'astro';

import {
  resolveAccountByIdForLocals,
  updateAccountProfileForLocals,
} from '../../../lib/server/storefrontBackend';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.account) {
    return json({ ok: false, error: 'Требуется вход.' }, 401);
  }

  try {
    const body = (await request.json()) as {
      fullName?: string;
      phone?: string;
      telegramHandle?: string;
      preferredContact?: string;
    };

    const account = await updateAccountProfileForLocals(locals, locals.account.id, {
      fullName: typeof body.fullName === 'string' ? body.fullName : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      telegramHandle: typeof body.telegramHandle === 'string' ? body.telegramHandle : '',
      preferredContact: typeof body.preferredContact === 'string' ? body.preferredContact : 'email',
    });

    return json({
      ok: true,
      account,
    });
  } catch (error) {
    console.error('Account profile API failed.', error);

    return json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Не удалось сохранить профиль.',
      },
      500,
    );
  }
};

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.account) {
    return json({ ok: false, error: 'Требуется вход.' }, 401);
  }

  const account = await resolveAccountByIdForLocals(locals, locals.account.id);

  if (!account) {
    return json({ ok: false, error: 'Аккаунт не найден.' }, 404);
  }

  return json({
    ok: true,
    account,
  });
};
