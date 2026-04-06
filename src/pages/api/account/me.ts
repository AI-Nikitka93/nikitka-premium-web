import type { APIRoute } from 'astro';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

export const GET: APIRoute = async ({ locals }) => {
  return json({
    ok: true,
    account: locals.account,
  });
};
