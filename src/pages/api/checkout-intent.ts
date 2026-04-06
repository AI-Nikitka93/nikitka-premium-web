import type { APIRoute } from 'astro';

import {
  type CheckoutIntentItemInput,
} from '../../lib/server/checkoutIntent';
import {
  addPendingRewardForIntentForLocals,
  createCheckoutIntentForLocals,
  notifyCheckoutIntentForLocals,
} from '../../lib/server/storefrontBackend';

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

function sanitizeItem(item: unknown): CheckoutIntentItemInput | null {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const candidate = item as Record<string, unknown>;

  if (
    typeof candidate.id !== 'number' ||
    typeof candidate.title !== 'string' ||
    typeof candidate.quantity !== 'number' ||
    typeof candidate.priceStars !== 'number' ||
    typeof candidate.sku !== 'string'
  ) {
    return null;
  }

  const quantity = Math.max(1, Math.floor(candidate.quantity));

  return {
    id: candidate.id,
    title: candidate.title.trim(),
    quantity,
    priceStars: candidate.priceStars,
    sku: candidate.sku.trim(),
    sizeLabel: typeof candidate.sizeLabel === 'string' && candidate.sizeLabel.trim() ? candidate.sizeLabel.trim() : undefined,
  };
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = (await request.json()) as {
      customerName?: string;
      customerContact?: string;
      customerNote?: string;
      items?: unknown[];
    };

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerContact = typeof body.customerContact === 'string' ? body.customerContact.trim() : '';
    const customerNote = typeof body.customerNote === 'string' ? body.customerNote.trim() : '';
    const items = Array.isArray(body.items)
      ? body.items
          .map((item) => sanitizeItem(item))
          .filter((item): item is CheckoutIntentItemInput => item !== null)
      : [];

    if (!customerName || customerName.length < 2) {
      return json({ ok: false, error: 'Customer name is required.' }, 400);
    }

    if (!customerContact || customerContact.length < 3) {
      return json({ ok: false, error: 'Customer contact is required.' }, 400);
    }

    if (items.length === 0) {
      return json({ ok: false, error: 'Cart is empty.' }, 400);
    }

    const record = await createCheckoutIntentForLocals(locals, {
      sessionId: locals.session.id,
      accountId: locals.account?.id,
      customerName,
      customerContact,
      customerNote,
      items,
    });

    if (locals.account?.id) {
      await addPendingRewardForIntentForLocals(locals, locals.account.id, record.intentId, record.totalStars);
    }

    const notification = await notifyCheckoutIntentForLocals(locals, record);

    return json({
      ok: true,
      intentId: record.intentId,
      totalStars: record.totalStars,
      notified: notification.delivered,
      notificationReason: notification.reason,
    });
  } catch (error) {
    console.error('Checkout intent API failed.', error);

    return json(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown checkout intent error.',
      },
      500,
    );
  }
};
