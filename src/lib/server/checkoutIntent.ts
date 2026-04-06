import type { D1Database } from '@cloudflare/workers-types';

import { TelegramApi } from './telegram';

export type CheckoutIntentStatusCode =
  | 'new'
  | 'awaiting_payment'
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export interface CheckoutIntentItemInput {
  id: number;
  title: string;
  quantity: number;
  priceStars: number;
  sku: string;
  sizeLabel?: string;
}

export interface CheckoutIntentInput {
  sessionId: string;
  accountId?: string;
  customerName: string;
  customerContact: string;
  customerNote: string;
  items: CheckoutIntentItemInput[];
}

export interface CheckoutIntentRecord extends CheckoutIntentInput {
  intentId: string;
  totalStars: number;
  source: 'web';
  status: CheckoutIntentStatusCode;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutIntentNotificationResult {
  delivered: boolean;
  reason: 'sent' | 'missing_config' | 'failed';
}

export interface CheckoutIntentStatusMeta {
  code: CheckoutIntentStatusCode;
  label: string;
  description: string;
  step: number;
  totalSteps: number;
  tone: 'brand' | 'success' | 'danger';
}

export interface CheckoutIntentTimelineStep {
  key: string;
  label: string;
  description: string;
  state: 'complete' | 'current' | 'upcoming' | 'cancelled';
}

export interface CheckoutIntentSummary {
  intentId: string;
  sessionId: string;
  accountId?: string;
  customerName: string;
  customerContact: string;
  customerNote: string;
  totalStars: number;
  source: 'web';
  status: string;
  statusMeta: CheckoutIntentStatusMeta;
  createdAt: string;
  updatedAt: string;
  items: CheckoutIntentItemInput[];
}

interface CheckoutIntentRow {
  intent_id: string;
  session_id: string;
  account_id: string | null;
  customer_name: string;
  customer_contact: string;
  customer_note: string;
  total_stars: number;
  items_json: string;
  source: 'web';
  status: string;
  created_at: string;
  updated_at: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function computeTotalStars(items: CheckoutIntentItemInput[]): number {
  return items.reduce((sum, item) => sum + item.priceStars * item.quantity, 0);
}

function parseCheckoutIntentItems(rawItemsJson: string): CheckoutIntentItemInput[] {
  try {
    const parsed = JSON.parse(rawItemsJson) as CheckoutIntentItemInput[];

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((item) => ({
      id: Number(item.id),
      title: safeText(String(item.title ?? 'Товар')),
      quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      priceStars: Math.max(0, Math.floor(Number(item.priceStars) || 0)),
      sku: safeText(String(item.sku ?? '')),
      sizeLabel: item.sizeLabel ? safeText(String(item.sizeLabel)) : undefined,
    }));
  } catch {
    return [];
  }
}

export function normalizeCheckoutIntentStatus(status: string | null | undefined): CheckoutIntentStatusCode {
  const normalized = safeText(status ?? '').toLowerCase();

  if (normalized === 'awaiting_payment') {
    return 'awaiting_payment';
  }

  if (normalized === 'pending') {
    return 'pending';
  }

  if (normalized === 'confirmed') {
    return 'confirmed';
  }

  if (normalized === 'shipped') {
    return 'shipped';
  }

  if (normalized === 'completed') {
    return 'completed';
  }

  if (normalized === 'cancelled' || normalized === 'canceled') {
    return 'cancelled';
  }

  return 'new';
}

export function describeCheckoutIntentStatus(status: string | null | undefined): CheckoutIntentStatusMeta {
  const code = normalizeCheckoutIntentStatus(status);

  if (code === 'awaiting_payment') {
    return {
      code,
      label: 'Ожидает оплаты',
      description: 'Заказ собран в черновик. Нужна оплата или финальное подтверждение перед запуском в работу.',
      step: 2,
      totalSteps: 5,
      tone: 'brand',
    };
  }

  if (code === 'pending') {
    return {
      code,
      label: 'Уточняем детали',
      description: 'Менеджер уже видит заявку и проверяет размеры, наличие и удобный способ связи.',
      step: 3,
      totalSteps: 5,
      tone: 'brand',
    };
  }

  if (code === 'confirmed') {
    return {
      code,
      label: 'Заказ подтвержден',
      description: 'Все детали согласованы, заказ закреплен и передан в следующий этап.',
      step: 3,
      totalSteps: 5,
      tone: 'success',
    };
  }

  if (code === 'shipped') {
    return {
      code,
      label: 'Передан на отправку',
      description: 'Заказ уже отправлен или находится в финальной доставке к клиенту.',
      step: 4,
      totalSteps: 5,
      tone: 'success',
    };
  }

  if (code === 'completed') {
    return {
      code,
      label: 'Заказ завершен',
      description: 'Маршрут заказа закрыт. Можно возвращаться за следующими вещами и бонусами.',
      step: 5,
      totalSteps: 5,
      tone: 'success',
    };
  }

  if (code === 'cancelled') {
    return {
      code,
      label: 'Заказ отменен',
      description: 'Этот заказ больше не находится в работе. При желании можно собрать новую заявку заново.',
      step: 1,
      totalSteps: 5,
      tone: 'danger',
    };
  }

  return {
    code: 'new',
    label: 'Заявка получена',
    description: 'Мы сохранили заказ и уже можем связаться для подтверждения деталей.',
    step: 1,
    totalSteps: 5,
    tone: 'brand',
  };
}

export function buildCheckoutIntentTimeline(status: string | null | undefined): CheckoutIntentTimelineStep[] {
  const meta = describeCheckoutIntentStatus(status);
  const baseSteps: Array<Omit<CheckoutIntentTimelineStep, 'state'>> = [
    {
      key: 'received',
      label: 'Заявка получена',
      description: 'Заказ сохранен в системе.',
    },
    {
      key: 'contact',
      label: 'Контакт и детали',
      description: 'Проверяем контакт, размеры и уточнения.',
    },
    {
      key: 'confirmed',
      label: 'Подтверждение',
      description: 'Фиксируем состав и переводим заказ в работу.',
    },
    {
      key: 'shipping',
      label: 'Отправка',
      description: 'Заказ передается в доставку или финальную выдачу.',
    },
    {
      key: 'done',
      label: 'Завершение',
      description: 'Маршрут заказа закрыт.',
    },
  ];

  return baseSteps.map((step, index) => {
    const stepNumber = index + 1;

    if (meta.code === 'cancelled') {
      if (stepNumber < meta.step) {
        return { ...step, state: 'complete' };
      }

      if (stepNumber === meta.step) {
        return { ...step, state: 'cancelled' };
      }

      return { ...step, state: 'cancelled' };
    }

    if (stepNumber < meta.step) {
      return { ...step, state: 'complete' };
    }

    if (stepNumber === meta.step) {
      return { ...step, state: 'current' };
    }

    return { ...step, state: 'upcoming' };
  });
}

async function hasColumn(db: D1Database, tableName: string, columnName: string): Promise<boolean> {
  const { results } = await db.prepare(`PRAGMA table_info(${tableName})`).all<{ name: string }>();

  return results.some((row) => row.name === columnName);
}

export async function ensureCheckoutIntentTable(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS checkout_intents (
        intent_id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        account_id TEXT,
        customer_name TEXT NOT NULL,
        customer_contact TEXT NOT NULL,
        customer_note TEXT NOT NULL DEFAULT '',
        total_stars INTEGER NOT NULL,
        items_json TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'web',
        status TEXT NOT NULL DEFAULT 'new',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_checkout_intents_created_at
      ON checkout_intents(created_at DESC)
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_checkout_intents_session_id
      ON checkout_intents(session_id)
    `),
  ]);

  if (!(await hasColumn(db, 'checkout_intents', 'account_id'))) {
    await db.prepare(`ALTER TABLE checkout_intents ADD COLUMN account_id TEXT`).run();
  }

  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_checkout_intents_account_id
    ON checkout_intents(account_id)
  `).run();

  if (!(await hasColumn(db, 'checkout_intents', 'updated_at'))) {
    await db.prepare(`ALTER TABLE checkout_intents ADD COLUMN updated_at TEXT`).run();
  }

  await db.prepare(`
    UPDATE checkout_intents
    SET updated_at = created_at
    WHERE updated_at IS NULL OR TRIM(updated_at) = ''
  `).run();
}

export async function createCheckoutIntent(
  db: D1Database,
  input: CheckoutIntentInput,
): Promise<CheckoutIntentRecord> {
  await ensureCheckoutIntentTable(db);

  const intentId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const totalStars = computeTotalStars(input.items);
  const normalizedName = safeText(input.customerName);
  const normalizedContact = safeText(input.customerContact);
  const normalizedNote = safeText(input.customerNote);

  await db
    .prepare(
      `
        INSERT INTO checkout_intents (
          intent_id,
          session_id,
          account_id,
          customer_name,
          customer_contact,
          customer_note,
          total_stars,
          items_json,
          source,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'web', 'new', ?, ?)
      `,
    )
    .bind(
      intentId,
      input.sessionId,
      input.accountId ?? null,
      normalizedName,
      normalizedContact,
      normalizedNote,
      totalStars,
      JSON.stringify(input.items),
      createdAt,
      createdAt,
    )
    .run();

  return {
    intentId,
    sessionId: input.sessionId,
    accountId: input.accountId,
    customerName: normalizedName,
    customerContact: normalizedContact,
    customerNote: normalizedNote,
    items: input.items,
    totalStars,
    source: 'web',
    status: 'new',
    createdAt,
    updatedAt: createdAt,
  };
}

function toCheckoutIntentSummary(row: CheckoutIntentRow): CheckoutIntentSummary {
  return {
    intentId: row.intent_id,
    sessionId: row.session_id,
    accountId: row.account_id ?? undefined,
    customerName: row.customer_name,
    customerContact: row.customer_contact,
    customerNote: row.customer_note,
    totalStars: row.total_stars,
    source: row.source,
    status: row.status,
    statusMeta: describeCheckoutIntentStatus(row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
    items: parseCheckoutIntentItems(row.items_json),
  };
}

export async function getCheckoutIntentForViewer(
  db: D1Database,
  intentId: string,
  viewer: {
    sessionId: string;
    accountId?: string | null;
  },
): Promise<CheckoutIntentSummary | null> {
  await ensureCheckoutIntentTable(db);

  const row = await db
    .prepare(`
      SELECT
        intent_id,
        session_id,
        account_id,
        customer_name,
        customer_contact,
        customer_note,
        total_stars,
        items_json,
        source,
        status,
        created_at,
        updated_at
      FROM checkout_intents
      WHERE intent_id = ?
        AND (
          session_id = ?
          OR (? IS NOT NULL AND account_id = ?)
        )
      LIMIT 1
    `)
    .bind(intentId, viewer.sessionId, viewer.accountId ?? null, viewer.accountId ?? '')
    .first<CheckoutIntentRow>();

  return row ? toCheckoutIntentSummary(row) : null;
}

export function buildCheckoutIntentMessage(record: CheckoutIntentRecord, siteUrl?: string): string {
  const itemsText = record.items
    .map((item) => {
      const subtotal = item.priceStars * item.quantity;
      const sizeSuffix = item.sizeLabel ? `, size ${escapeHtml(item.sizeLabel)}` : '';

      return `• <b>${escapeHtml(item.title)}</b> × ${item.quantity} = <b>${subtotal} ★</b> <code>${escapeHtml(item.sku)}</code>${sizeSuffix}`;
    })
    .join('\n');

  const noteBlock = record.customerNote
    ? `\n<b>Комментарий:</b>\n${escapeHtml(record.customerNote)}\n`
    : '';
  const storefrontBlock = siteUrl ? `\n<b>Storefront:</b> ${escapeHtml(siteUrl)}` : '';
  const trackingUrl = siteUrl ? `${siteUrl.replace(/\/$/, '')}/order/${record.intentId}` : '';
  const trackingBlock = trackingUrl ? `\n<b>Tracking:</b> ${escapeHtml(trackingUrl)}` : '';

  return [
    '<b>Новый Checkout Intent</b>',
    '',
    `<b>ID:</b> <code>${record.intentId}</code>`,
    `<b>Сессия:</b> <code>${record.sessionId}</code>`,
    `<b>Клиент:</b> ${escapeHtml(record.customerName)}`,
    `<b>Контакт:</b> ${escapeHtml(record.customerContact)}`,
    `<b>Итого:</b> <b>${record.totalStars} ★</b>`,
    '<b>Позиции:</b>',
    itemsText,
    noteBlock.trim(),
    storefrontBlock.trim(),
    trackingBlock.trim(),
  ]
    .filter(Boolean)
    .join('\n');
}

export async function notifyCheckoutIntent(
  env: App.Locals['runtime']['env'],
  record: CheckoutIntentRecord,
): Promise<CheckoutIntentNotificationResult> {
  const token = env.BOT_TOKEN?.trim();
  const chatId = env.ADMIN_CHAT_ID ? Number(env.ADMIN_CHAT_ID) : 0;

  if (!token || !chatId) {
    return {
      delivered: false,
      reason: 'missing_config',
    };
  }

  try {
    const telegram = new TelegramApi(token);
    await telegram.sendMessage({
      chat_id: chatId,
      text: buildCheckoutIntentMessage(record, env.SITE_URL ?? env.WORKER_PUBLIC_URL),
      parse_mode: 'HTML',
    });

    return {
      delivered: true,
      reason: 'sent',
    };
  } catch (error) {
    console.error('Failed to notify Telegram admin about checkout intent.', error);

    return {
      delivered: false,
      reason: 'failed',
    };
  }
}
