import type { APIRoute } from 'astro';

import {
  issueLoginCodeForLocals,
  normalizeAccountEmail,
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
  try {
    const body = (await request.json()) as {
      email?: string;
    };
    const email = typeof body.email === 'string' ? normalizeAccountEmail(body.email) : '';

    if (!email || !email.includes('@')) {
      return json({ ok: false, error: 'Введите корректный email.' }, 400);
    }

    const result = await issueLoginCodeForLocals(locals, {
      email,
      sessionId: locals.session.id,
      allowPreview: true,
    });

    return json({
      ok: true,
      email: result.email,
      delivery: result.delivery,
      expiresAt: result.expiresAt,
      previewCode: result.previewCode,
    });
  } catch (error) {
    console.error('Account request-code API failed.', error);

    return json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Не удалось отправить код.',
      },
      500,
    );
  }
};
