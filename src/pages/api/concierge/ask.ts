import type { APIRoute } from 'astro';

import { askGroundedConcierge, type ConciergeTurn } from '../../../lib/server/concierge';
import { getCatalog } from '../../../lib/server/catalog';
import { staticCatalogCategories, staticCatalogProducts } from '../../../lib/catalogStatic';
import { resolveServerEnv } from '../../../lib/server/serverEnv';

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
      message?: string;
      history?: ConciergeTurn[];
      currentProductId?: number;
    };
    const message = typeof body.message === 'string' ? body.message : '';

    if (!message.trim()) {
      return json({ ok: false, error: 'Message is required.' }, 400);
    }

    const catalog = locals.runtime?.env?.DB
      ? await getCatalog(locals.runtime.env.DB)
      : {
          categories: staticCatalogCategories,
          products: staticCatalogProducts,
        };
    const answer = await askGroundedConcierge({
      env: resolveServerEnv(locals) as App.Locals['runtime']['env'],
      message,
      history: body.history,
      catalog,
      focusProductId: typeof body.currentProductId === 'number' ? body.currentProductId : null,
    });

    return json({
      ok: true,
      answer: answer.text,
      recommendedProductIds: answer.recommendedProductIds,
      model: answer.model,
      source: answer.source,
    });
  } catch (error) {
    console.error('Concierge API failed.', error);

    return json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown concierge error.',
      },
      500,
    );
  }
};
