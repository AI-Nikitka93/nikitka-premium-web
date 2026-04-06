import { neon } from '@neondatabase/serverless';

import type {
  AccountDashboard,
  AccountOrder,
  AccountSummary,
  LoyaltyTransaction,
} from './account';
import {
  buildCheckoutIntentMessage,
  buildCheckoutIntentTimeline,
  describeCheckoutIntentStatus,
  type CheckoutIntentInput,
  type CheckoutIntentNotificationResult,
  type CheckoutIntentRecord,
  type CheckoutIntentSummary,
  type CheckoutIntentTimelineStep,
} from './checkoutIntent';
import { resolveRuntimeSessionSecret } from './sessionSecret';
import type { ServerEnv } from './serverEnv';

interface NeonAccountRow {
  account_id: string;
  email: string;
  full_name: string;
  phone: string;
  telegram_handle: string;
  preferred_contact: string;
  loyalty_balance: number;
  loyalty_tier: string;
  created_at: string;
  last_login_at: string | null;
  loyalty_pending: number;
}

interface NeonLoginCodeRow {
  code_id: string;
  code_hash: string;
  expires_at: string;
  attempt_count: number;
}

interface NeonOAuthIdentityRow {
  account_id: string;
}

interface NeonOrderRow {
  intent_id: string;
  total_stars: number;
  status: string;
  customer_name: string;
  customer_contact: string;
  customer_note: string;
  created_at: string;
  updated_at: string | null;
  items_json: string;
}

interface NeonCheckoutRow {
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

interface NeonLoyaltyRow {
  transaction_id: string;
  direction: 'credit' | 'debit';
  amount: number;
  reason: string;
  status: 'available' | 'pending' | 'used' | 'expired';
  note: string;
  order_ref: string;
  created_at: string;
  expires_at: string | null;
}

const LOGIN_CODE_TTL_MINUTES = 15;
const MAX_CODE_ATTEMPTS = 5;
const WELCOME_BONUS_STARS = 150;

const sqlCache = new Map<string, any>();
const ensureCache = new Map<string, Promise<void>>();

function getSql(connectionString: string) {
  const cached = sqlCache.get(connectionString);

  if (cached) {
    return cached;
  }

  const client = neon(connectionString);
  sqlCache.set(connectionString, client);
  return client;
}

function safeText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function computeTier(balance: number): string {
  if (balance >= 600) {
    return 'Heritage Circle';
  }

  if (balance >= 150) {
    return 'Forest Member';
  }

  return 'Member';
}

function futureIsoMinutes(minutes: number): string {
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

function generateLoginCode(): string {
  const randomValue = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  return `${randomValue % 1_000_000}`.padStart(6, '0');
}

function computeTotalStars(items: CheckoutIntentInput['items']): number {
  return items.reduce((sum, item) => sum + item.priceStars * item.quantity, 0);
}

function parseItems(rawItemsJson: string): CheckoutIntentInput['items'] {
  try {
    const parsed = JSON.parse(rawItemsJson) as CheckoutIntentInput['items'];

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

async function sha256Hex(value: string): Promise<string> {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashLoginCode(secret: string, email: string, code: string): Promise<string> {
  return sha256Hex(`${secret}:${normalizeEmail(email)}:${code.trim()}`);
}

async function ensureTables(connectionString: string): Promise<void> {
  const cached = ensureCache.get(connectionString);

  if (cached) {
    return cached;
  }

  const sql = getSql(connectionString);
  const promise = (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS web_customers (
        account_id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        telegram_handle TEXT NOT NULL DEFAULT '',
        preferred_contact TEXT NOT NULL DEFAULT 'email',
        loyalty_balance INTEGER NOT NULL DEFAULT 0,
        loyalty_tier TEXT NOT NULL DEFAULT 'Member',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        last_login_at TIMESTAMPTZ
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_web_customers_email ON web_customers(email)`;

    await sql`
      CREATE TABLE IF NOT EXISTS account_login_codes (
        code_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        session_id TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_account_login_codes_email ON account_login_codes(email, created_at DESC)`;

    await sql`
      CREATE TABLE IF NOT EXISTS loyalty_transactions (
        transaction_id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        direction TEXT NOT NULL,
        amount INTEGER NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'available',
        note TEXT NOT NULL DEFAULT '',
        order_ref TEXT NOT NULL DEFAULT '',
        expires_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_account_id ON loyalty_transactions(account_id, created_at DESC)`;

    await sql`
      CREATE TABLE IF NOT EXISTS account_oauth_identities (
        identity_id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_user_id TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(provider, provider_user_id)
      )
    `;
    await sql`
      CREATE INDEX IF NOT EXISTS idx_account_oauth_identities_account_id
      ON account_oauth_identities(account_id, provider)
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS checkout_intents (
        intent_id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        account_id TEXT,
        customer_name TEXT NOT NULL,
        customer_contact TEXT NOT NULL,
        customer_note TEXT NOT NULL DEFAULT '',
        total_stars INTEGER NOT NULL,
        items_json JSONB NOT NULL,
        source TEXT NOT NULL DEFAULT 'web',
        status TEXT NOT NULL DEFAULT 'new',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_checkout_intents_created_at ON checkout_intents(created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_checkout_intents_session_id ON checkout_intents(session_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_checkout_intents_account_id ON checkout_intents(account_id)`;
  })();

  ensureCache.set(connectionString, promise);

  try {
    await promise;
  } catch (error) {
    ensureCache.delete(connectionString);
    throw error;
  }
}

function mapAccount(row: NeonAccountRow): AccountSummary {
  return {
    id: row.account_id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    telegramHandle: row.telegram_handle,
    preferredContact:
      row.preferred_contact === 'telegram' || row.preferred_contact === 'phone'
        ? row.preferred_contact
        : 'email',
    loyaltyBalance: row.loyalty_balance,
    loyaltyPending: row.loyalty_pending ?? 0,
    loyaltyTier: row.loyalty_tier,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

async function getAccountByField(
  connectionString: string,
  field: 'account_id' | 'email',
  value: string,
): Promise<AccountSummary | null> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const rows = (field === 'account_id'
    ? await sql`
        SELECT
          wc.account_id,
          wc.email,
          wc.full_name,
          wc.phone,
          wc.telegram_handle,
          wc.preferred_contact,
          wc.loyalty_balance,
          wc.loyalty_tier,
          wc.created_at::text AS created_at,
          wc.last_login_at::text AS last_login_at,
          COALESCE((
            SELECT SUM(amount)
            FROM loyalty_transactions lt
            WHERE lt.account_id = wc.account_id AND lt.status = 'pending'
          ), 0)::int AS loyalty_pending
        FROM web_customers wc
        WHERE wc.account_id = ${value}
        LIMIT 1
      `
    : await sql`
        SELECT
          wc.account_id,
          wc.email,
          wc.full_name,
          wc.phone,
          wc.telegram_handle,
          wc.preferred_contact,
          wc.loyalty_balance,
          wc.loyalty_tier,
          wc.created_at::text AS created_at,
          wc.last_login_at::text AS last_login_at,
          COALESCE((
            SELECT SUM(amount)
            FROM loyalty_transactions lt
            WHERE lt.account_id = wc.account_id AND lt.status = 'pending'
          ), 0)::int AS loyalty_pending
        FROM web_customers wc
        WHERE wc.email = ${normalizeEmail(value)}
        LIMIT 1
      `) as NeonAccountRow[];

  return rows[0] ? mapAccount(rows[0]) : null;
}

export async function getNeonAccountById(connectionString: string, accountId: string): Promise<AccountSummary | null> {
  return getAccountByField(connectionString, 'account_id', accountId);
}

export async function getNeonAccountByEmail(connectionString: string, email: string): Promise<AccountSummary | null> {
  return getAccountByField(connectionString, 'email', email);
}

async function touchLastLogin(connectionString: string, accountId: string): Promise<void> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const now = new Date().toISOString();

  await sql`
    UPDATE web_customers
    SET last_login_at = ${now}::timestamptz, updated_at = ${now}::timestamptz
    WHERE account_id = ${accountId}
  `;
}

async function updateAccountNameIfMissing(
  connectionString: string,
  accountId: string,
  fullName?: string,
): Promise<void> {
  const normalizedFullName = safeText(fullName);

  if (!normalizedFullName) {
    return;
  }

  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const updatedAt = new Date().toISOString();

  await sql`
    UPDATE web_customers
    SET
      full_name = CASE WHEN TRIM(full_name) = '' THEN ${normalizedFullName} ELSE full_name END,
      updated_at = ${updatedAt}::timestamptz
    WHERE account_id = ${accountId}
  `;
}

async function getAccountByOAuthIdentity(
  connectionString: string,
  provider: string,
  providerUserId: string,
): Promise<AccountSummary | null> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const rows = (await sql`
    SELECT account_id
    FROM account_oauth_identities
    WHERE provider = ${provider} AND provider_user_id = ${providerUserId}
    LIMIT 1
  `) as NeonOAuthIdentityRow[];

  return rows[0]?.account_id ? getNeonAccountById(connectionString, rows[0].account_id) : null;
}

async function linkOAuthIdentity(
  connectionString: string,
  input: {
    accountId: string;
    provider: string;
    providerUserId: string;
    email: string;
  },
): Promise<void> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const identityId = crypto.randomUUID();
  const updatedAt = new Date().toISOString();

  await sql`
    INSERT INTO account_oauth_identities (
      identity_id,
      account_id,
      provider,
      provider_user_id,
      email,
      created_at,
      updated_at
    )
    VALUES (
      ${identityId},
      ${input.accountId},
      ${input.provider},
      ${input.providerUserId},
      ${normalizeEmail(input.email)},
      ${updatedAt}::timestamptz,
      ${updatedAt}::timestamptz
    )
    ON CONFLICT (provider, provider_user_id)
    DO UPDATE SET
      account_id = EXCLUDED.account_id,
      email = EXCLUDED.email,
      updated_at = EXCLUDED.updated_at
  `;
}

async function addTransaction(
  connectionString: string,
  input: {
    accountId: string;
    direction: 'credit' | 'debit';
    amount: number;
    reason: string;
    status: 'available' | 'pending' | 'used' | 'expired';
    note?: string;
    orderRef?: string;
    expiresAt?: string | null;
  },
): Promise<void> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const transactionId = crypto.randomUUID();
  const normalizedAmount = Math.max(0, Math.floor(input.amount));
  const createdAt = new Date().toISOString();

  await sql`
    INSERT INTO loyalty_transactions (
      transaction_id,
      account_id,
      direction,
      amount,
      reason,
      status,
      note,
      order_ref,
      expires_at,
      created_at
    )
    VALUES (
      ${transactionId},
      ${input.accountId},
      ${input.direction},
      ${normalizedAmount},
      ${input.reason},
      ${input.status},
      ${safeText(input.note)},
      ${safeText(input.orderRef)},
      ${input.expiresAt ? `${input.expiresAt}` : null}::timestamptz,
      ${createdAt}::timestamptz
    )
  `;

  if (input.status === 'available' && normalizedAmount > 0) {
    const delta = input.direction === 'debit' ? -normalizedAmount : normalizedAmount;

    await sql`
      UPDATE web_customers
      SET loyalty_balance = loyalty_balance + ${delta}, updated_at = ${createdAt}::timestamptz
      WHERE account_id = ${input.accountId}
    `;

    const account = await getNeonAccountById(connectionString, input.accountId);

    if (account) {
      await sql`
        UPDATE web_customers
        SET loyalty_tier = ${computeTier(account.loyaltyBalance)}, updated_at = ${createdAt}::timestamptz
        WHERE account_id = ${input.accountId}
      `;
    }
  }
}

async function createAccount(
  connectionString: string,
  input: {
    email: string;
    fullName?: string;
  },
): Promise<AccountSummary> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const accountId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await sql`
    INSERT INTO web_customers (
      account_id,
      email,
      full_name,
      preferred_contact,
      loyalty_balance,
      loyalty_tier,
      created_at,
      updated_at,
      last_login_at
    )
    VALUES (
      ${accountId},
      ${normalizeEmail(input.email)},
      ${safeText(input.fullName)},
      'email',
      0,
      'Member',
      ${createdAt}::timestamptz,
      ${createdAt}::timestamptz,
      ${createdAt}::timestamptz
    )
  `;

  await addTransaction(connectionString, {
    accountId,
    direction: 'credit',
    amount: WELCOME_BONUS_STARS,
    reason: 'welcome_bonus',
    status: 'available',
    note: 'Приветственный бонус за создание кабинета',
  });

  return (await getNeonAccountById(connectionString, accountId)) as AccountSummary;
}

export async function issueNeonLoginCode(
  connectionString: string,
  env: ServerEnv & Partial<Pick<App.Locals['runtime']['env'], 'SESSION'>>,
  input: {
    email: string;
    sessionId: string;
    allowPreview?: boolean;
  },
): Promise<{
  email: string;
  codeId: string;
  expiresAt: string;
  delivery: 'email' | 'preview';
  previewCode?: string;
}> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const email = normalizeEmail(input.email);
  const code = generateLoginCode();
  const codeId = crypto.randomUUID();
  const expiresAt = futureIsoMinutes(LOGIN_CODE_TTL_MINUTES);
  const sessionSecret = env.SESSION
    ? await resolveRuntimeSessionSecret({
        SESSION: env.SESSION,
        SESSION_COOKIE_SECRET: env.SESSION_COOKIE_SECRET,
      })
    : env.SESSION_COOKIE_SECRET || 'static-build-session-secret-0123456789abcdef';
  const codeHash = await hashLoginCode(sessionSecret, email, code);

  await sql`DELETE FROM account_login_codes WHERE email = ${email} OR expires_at < NOW()`;
  await sql`
    INSERT INTO account_login_codes (
      code_id,
      email,
      code_hash,
      session_id,
      attempt_count,
      expires_at,
      created_at
    )
    VALUES (
      ${codeId},
      ${email},
      ${codeHash},
      ${input.sessionId},
      0,
      ${expiresAt}::timestamptz,
      NOW()
    )
  `;

  const resendApiKey = env.RESEND_API_KEY?.trim();
  const resendFromEmail = env.RESEND_FROM_EMAIL?.trim();

  if (resendApiKey && resendFromEmail) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFromEmail,
        to: [email],
        subject: 'Код входа в NIKITKA PREMIUM',
        html: `
          <div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#111;">
            <h1 style="margin:0 0 16px;">Ваш код входа</h1>
            <p style="margin:0 0 16px;">Введите этот код на сайте NIKITKA PREMIUM:</p>
            <p style="font-size:32px;font-weight:700;letter-spacing:0.2em;margin:0 0 16px;">${code}</p>
            <p style="margin:0;color:#666;">Код действует ${LOGIN_CODE_TTL_MINUTES} минут.</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Email delivery failed: ${response.status} ${errorText}`);
    }

    return {
      email,
      codeId,
      expiresAt,
      delivery: 'email',
    };
  }

  if (!input.allowPreview) {
    throw new Error('Email delivery is not configured.');
  }

  return {
    email,
    codeId,
    expiresAt,
    delivery: 'preview',
    previewCode: code,
  };
}

export async function verifyNeonLoginCode(
  connectionString: string,
  env: ServerEnv & Partial<Pick<App.Locals['runtime']['env'], 'SESSION'>>,
  input: {
    email: string;
    code: string;
    sessionId: string;
    fullName?: string;
  },
): Promise<{
  account: AccountSummary;
  created: boolean;
}> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const email = normalizeEmail(input.email);
  const rows = (await sql`
    SELECT
      code_id,
      code_hash,
      expires_at::text AS expires_at,
      attempt_count
    FROM account_login_codes
    WHERE email = ${email}
    ORDER BY created_at DESC
    LIMIT 1
  `) as NeonLoginCodeRow[];
  const row = rows[0];

  if (!row) {
    throw new Error('Код не найден. Запросите новый.');
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await sql`DELETE FROM account_login_codes WHERE email = ${email}`;
    throw new Error('Срок действия кода истек. Запросите новый.');
  }

  if (row.attempt_count >= MAX_CODE_ATTEMPTS) {
    await sql`DELETE FROM account_login_codes WHERE email = ${email}`;
    throw new Error('Слишком много попыток. Запросите новый код.');
  }

  const sessionSecret = env.SESSION
    ? await resolveRuntimeSessionSecret({
        SESSION: env.SESSION,
        SESSION_COOKIE_SECRET: env.SESSION_COOKIE_SECRET,
      })
    : env.SESSION_COOKIE_SECRET || 'static-build-session-secret-0123456789abcdef';
  const codeHash = await hashLoginCode(sessionSecret, email, input.code);

  if (codeHash !== row.code_hash) {
    await sql`
      UPDATE account_login_codes
      SET attempt_count = attempt_count + 1
      WHERE code_id = ${row.code_id}
    `;
    throw new Error('Неверный код.');
  }

  const existingAccount = await getNeonAccountByEmail(connectionString, email);
  const account = existingAccount ?? (await createAccount(connectionString, { email, fullName: input.fullName }));

  await touchLastLogin(connectionString, account.id);
  await sql`DELETE FROM account_login_codes WHERE email = ${email}`;
  await linkSessionOrdersToAccount(connectionString, input.sessionId, account.id);

  return {
    account: (await getNeonAccountById(connectionString, account.id)) as AccountSummary,
    created: !existingAccount,
  };
}

export async function resolveNeonOAuthAccount(
  connectionString: string,
  input: {
    provider: string;
    providerUserId: string;
    email: string;
    emailVerified: boolean;
    fullName?: string;
    sessionId: string;
  },
): Promise<{
  account: AccountSummary;
  created: boolean;
}> {
  await ensureTables(connectionString);

  if (!input.emailVerified || !safeText(input.email)) {
    throw new Error('Provider did not return a verified email address.');
  }

  let account = await getAccountByOAuthIdentity(connectionString, input.provider, input.providerUserId);
  let created = false;

  if (!account) {
    const existingAccount = await getNeonAccountByEmail(connectionString, input.email);
    account = existingAccount ?? (await createAccount(connectionString, { email: input.email, fullName: input.fullName }));
    created = !existingAccount;
  }

  await linkOAuthIdentity(connectionString, {
    accountId: account.id,
    provider: input.provider,
    providerUserId: input.providerUserId,
    email: input.email,
  });
  await updateAccountNameIfMissing(connectionString, account.id, input.fullName);
  await touchLastLogin(connectionString, account.id);
  await linkSessionOrdersToAccount(connectionString, input.sessionId, account.id);

  return {
    account: (await getNeonAccountById(connectionString, account.id)) as AccountSummary,
    created,
  };
}

export async function addNeonPendingRewardForIntent(
  connectionString: string,
  accountId: string,
  intentId: string,
  totalStars: number,
): Promise<void> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const rewardAmount = Math.max(5, Math.round(totalStars * 0.05));
  const existing = (await sql`
    SELECT transaction_id
    FROM loyalty_transactions
    WHERE account_id = ${accountId} AND order_ref = ${intentId} AND reason = 'checkout_pending'
    LIMIT 1
  `) as Array<{ transaction_id: string }>;

  if (existing[0]) {
    return;
  }

  await addTransaction(connectionString, {
    accountId,
    direction: 'credit',
    amount: rewardAmount,
    reason: 'checkout_pending',
    status: 'pending',
    note: 'Ожидает подтверждения заказа',
    orderRef: intentId,
  });
}

export async function linkSessionOrdersToAccount(
  connectionString: string,
  sessionId: string,
  accountId: string,
): Promise<void> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const orders = (await sql`
    SELECT intent_id, total_stars
    FROM checkout_intents
    WHERE session_id = ${sessionId}
  `) as Array<{ intent_id: string; total_stars: number }>;

  await sql`
    UPDATE checkout_intents
    SET account_id = ${accountId}
    WHERE session_id = ${sessionId} AND (account_id IS NULL OR account_id = '')
  `;

  for (const order of orders) {
    await addNeonPendingRewardForIntent(connectionString, accountId, order.intent_id, order.total_stars);
  }
}

export async function createNeonCheckoutIntent(
  connectionString: string,
  input: CheckoutIntentInput,
): Promise<CheckoutIntentRecord> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const intentId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const totalStars = computeTotalStars(input.items);
  const customerName = safeText(input.customerName);
  const customerContact = safeText(input.customerContact);
  const customerNote = safeText(input.customerNote);

  await sql`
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
    VALUES (
      ${intentId},
      ${input.sessionId},
      ${input.accountId ?? null},
      ${customerName},
      ${customerContact},
      ${customerNote},
      ${totalStars},
      ${JSON.stringify(input.items)}::jsonb,
      'web',
      'new',
      ${createdAt}::timestamptz,
      ${createdAt}::timestamptz
    )
  `;

  return {
    intentId,
    sessionId: input.sessionId,
    accountId: input.accountId,
    customerName,
    customerContact,
    customerNote,
    items: input.items,
    totalStars,
    source: 'web',
    status: 'new',
    createdAt,
    updatedAt: createdAt,
  };
}

export async function getNeonCheckoutIntentForViewer(
  connectionString: string,
  intentId: string,
  viewer: {
    sessionId: string;
    accountId?: string | null;
  },
): Promise<CheckoutIntentSummary | null> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const rows = (await sql`
    SELECT
      intent_id,
      session_id,
      account_id,
      customer_name,
      customer_contact,
      customer_note,
      total_stars,
      items_json::text AS items_json,
      source,
      status,
      created_at::text AS created_at,
      updated_at::text AS updated_at
    FROM checkout_intents
    WHERE intent_id = ${intentId}
      AND (
        session_id = ${viewer.sessionId}
        OR (${viewer.accountId ?? null} IS NOT NULL AND account_id = ${viewer.accountId ?? ''})
      )
    LIMIT 1
  `) as NeonCheckoutRow[];
  const row = rows[0];

  if (!row) {
    return null;
  }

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
    items: parseItems(row.items_json),
  };
}

export async function getNeonAccountOrders(
  connectionString: string,
  accountId: string,
): Promise<AccountOrder[]> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const rows = (await sql`
    SELECT
      intent_id,
      total_stars,
      status,
      customer_name,
      customer_contact,
      customer_note,
      created_at::text AS created_at,
      updated_at::text AS updated_at,
      items_json::text AS items_json
    FROM checkout_intents
    WHERE account_id = ${accountId}
    ORDER BY created_at DESC
  `) as NeonOrderRow[];

  return rows.map((row) => {
    const items = parseItems(row.items_json);
    const itemCount = items.reduce((sum, item) => sum + Math.max(1, Math.floor(item.quantity ?? 1)), 0);
    const statusMeta = describeCheckoutIntentStatus(row.status);

    return {
      intentId: row.intent_id,
      totalStars: row.total_stars,
      status: statusMeta.label,
      statusCode: statusMeta.code,
      statusDescription: statusMeta.description,
      customerName: row.customer_name,
      customerContact: row.customer_contact,
      createdAt: row.created_at,
      updatedAt: row.updated_at ?? row.created_at,
      itemCount,
    };
  });
}

export async function getNeonLoyaltyTransactions(
  connectionString: string,
  accountId: string,
): Promise<LoyaltyTransaction[]> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const rows = (await sql`
    SELECT
      transaction_id,
      direction,
      amount,
      reason,
      status,
      note,
      order_ref,
      created_at::text AS created_at,
      expires_at::text AS expires_at
    FROM loyalty_transactions
    WHERE account_id = ${accountId}
    ORDER BY created_at DESC
  `) as NeonLoyaltyRow[];

  return rows.map((row) => ({
    transactionId: row.transaction_id,
    direction: row.direction,
    amount: row.amount,
    reason: row.reason,
    status: row.status,
    note: row.note,
    orderRef: row.order_ref,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  }));
}

export async function getNeonAccountDashboard(
  connectionString: string,
  accountId: string,
): Promise<AccountDashboard | null> {
  const account = await getNeonAccountById(connectionString, accountId);

  if (!account) {
    return null;
  }

  const [recentOrders, recentTransactions] = await Promise.all([
    getNeonAccountOrders(connectionString, accountId),
    getNeonLoyaltyTransactions(connectionString, accountId),
  ]);

  return {
    account,
    recentOrders: recentOrders.slice(0, 5),
    recentTransactions: recentTransactions.slice(0, 5),
    totalOrders: recentOrders.length,
  };
}

export async function updateNeonAccountProfile(
  connectionString: string,
  accountId: string,
  input: {
    fullName?: string;
    phone?: string;
    telegramHandle?: string;
    preferredContact?: string;
  },
): Promise<AccountSummary | null> {
  await ensureTables(connectionString);
  const sql = getSql(connectionString);
  const preferredContact =
    input.preferredContact === 'telegram' || input.preferredContact === 'phone'
      ? input.preferredContact
      : 'email';
  const updatedAt = new Date().toISOString();

  await sql`
    UPDATE web_customers
    SET
      full_name = ${safeText(input.fullName)},
      phone = ${safeText(input.phone)},
      telegram_handle = ${safeText(input.telegramHandle)},
      preferred_contact = ${preferredContact},
      updated_at = ${updatedAt}::timestamptz
    WHERE account_id = ${accountId}
  `;

  return getNeonAccountById(connectionString, accountId);
}

export async function notifyNeonCheckoutIntent(
  env: ServerEnv,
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
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: buildCheckoutIntentMessage(record, env.SITE_URL ?? env.WORKER_PUBLIC_URL),
        parse_mode: 'HTML',
      }),
    });

    if (!response.ok) {
      throw new Error(`Telegram sendMessage failed with ${response.status}.`);
    }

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

export { buildCheckoutIntentTimeline };
export type { CheckoutIntentTimelineStep };
