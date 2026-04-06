import type { D1Database } from '@cloudflare/workers-types';

import { describeCheckoutIntentStatus, ensureCheckoutIntentTable } from './checkoutIntent';
import { resolveRuntimeSessionSecret } from './sessionSecret';

export interface AccountSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  telegramHandle: string;
  preferredContact: 'email' | 'telegram' | 'phone';
  loyaltyBalance: number;
  loyaltyPending: number;
  loyaltyTier: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AccountOrder {
  intentId: string;
  totalStars: number;
  status: string;
  statusCode: string;
  statusDescription: string;
  customerName: string;
  customerContact: string;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
}

export interface LoyaltyTransaction {
  transactionId: string;
  direction: 'credit' | 'debit';
  amount: number;
  reason: string;
  status: 'available' | 'pending' | 'used' | 'expired';
  note: string;
  orderRef: string;
  createdAt: string;
  expiresAt: string | null;
}

export interface AccountDashboard {
  account: AccountSummary;
  recentOrders: AccountOrder[];
  recentTransactions: LoyaltyTransaction[];
  totalOrders: number;
}

interface AccountRow {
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
}

interface LoyaltyAggregateRow {
  pending_total: number | null;
}

interface LoginCodeRow {
  code_id: string;
  email: string;
  code_hash: string;
  expires_at: string;
  attempt_count: number;
}

interface OAuthIdentityRow {
  account_id: string;
}

interface OrderRow {
  intent_id: string;
  total_stars: number;
  status: string;
  customer_name: string;
  customer_contact: string;
  created_at: string;
  updated_at: string | null;
  items_json: string;
}

interface LoyaltyRow {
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

function safeText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

export function normalizeEmail(email: string): string {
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

function toAccountSummary(row: AccountRow, loyaltyPending: number): AccountSummary {
  return {
    id: row.account_id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    telegramHandle: row.telegram_handle,
    preferredContact: (row.preferred_contact === 'telegram' || row.preferred_contact === 'phone'
      ? row.preferred_contact
      : 'email'),
    loyaltyBalance: row.loyalty_balance,
    loyaltyPending,
    loyaltyTier: row.loyalty_tier,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

async function sha256Hex(value: string): Promise<string> {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));

  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashLoginCode(secret: string, email: string, code: string): Promise<string> {
  return sha256Hex(`${secret}:${normalizeEmail(email)}:${code.trim()}`);
}

function generateLoginCode(): string {
  const randomValue = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;

  return `${randomValue % 1_000_000}`.padStart(6, '0');
}

function futureIsoMinutes(minutes: number): string {
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

async function hasTable(db: D1Database, tableName: string): Promise<boolean> {
  const { results } = await db
    .prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table' AND name = ?
    `)
    .bind(tableName)
    .all<{ name: string }>();

  return results.length > 0;
}

async function hasColumn(db: D1Database, tableName: string, columnName: string): Promise<boolean> {
  const { results } = await db.prepare(`PRAGMA table_info(${tableName})`).all<{ name: string }>();

  return results.some((row) => row.name === columnName);
}

export async function ensureAccountTables(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS web_customers (
        account_id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        telegram_handle TEXT NOT NULL DEFAULT '',
        preferred_contact TEXT NOT NULL DEFAULT 'email',
        loyalty_balance INTEGER NOT NULL DEFAULT 0,
        loyalty_tier TEXT NOT NULL DEFAULT 'Member',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_login_at TEXT
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_web_customers_email
      ON web_customers(email)
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS account_login_codes (
        code_id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        session_id TEXT NOT NULL,
        attempt_count INTEGER NOT NULL DEFAULT 0,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_account_login_codes_email
      ON account_login_codes(email, created_at DESC)
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS loyalty_transactions (
        transaction_id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        direction TEXT NOT NULL,
        amount INTEGER NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'available',
        note TEXT NOT NULL DEFAULT '',
        order_ref TEXT NOT NULL DEFAULT '',
        expires_at TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_account_id
      ON loyalty_transactions(account_id, created_at DESC)
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS account_oauth_identities (
        identity_id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_user_id TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(provider, provider_user_id)
      )
    `),
    db.prepare(`
      CREATE INDEX IF NOT EXISTS idx_account_oauth_identities_account_id
      ON account_oauth_identities(account_id, provider)
    `),
  ]);

  await ensureCheckoutIntentTable(db);

  if (await hasTable(db, 'checkout_intents') && !(await hasColumn(db, 'checkout_intents', 'account_id'))) {
    await db.prepare(`ALTER TABLE checkout_intents ADD COLUMN account_id TEXT`).run();
  }

  await db.prepare(`
    CREATE INDEX IF NOT EXISTS idx_checkout_intents_account_id
    ON checkout_intents(account_id)
  `).run();
}

async function getPendingBalance(db: D1Database, accountId: string): Promise<number> {
  const row = await db
    .prepare(`
      SELECT COALESCE(SUM(amount), 0) AS pending_total
      FROM loyalty_transactions
      WHERE account_id = ? AND status = 'pending'
    `)
    .bind(accountId)
    .first<LoyaltyAggregateRow>();

  return row?.pending_total ?? 0;
}

export async function getAccountById(db: D1Database, accountId: string): Promise<AccountSummary | null> {
  await ensureAccountTables(db);

  const row = await db
    .prepare(`
      SELECT
        account_id,
        email,
        full_name,
        phone,
        telegram_handle,
        preferred_contact,
        loyalty_balance,
        loyalty_tier,
        created_at,
        last_login_at
      FROM web_customers
      WHERE account_id = ?
      LIMIT 1
    `)
    .bind(accountId)
    .first<AccountRow>();

  if (!row) {
    return null;
  }

  return toAccountSummary(row, await getPendingBalance(db, row.account_id));
}

export async function getAccountByEmail(db: D1Database, email: string): Promise<AccountSummary | null> {
  await ensureAccountTables(db);

  const row = await db
    .prepare(`
      SELECT
        account_id,
        email,
        full_name,
        phone,
        telegram_handle,
        preferred_contact,
        loyalty_balance,
        loyalty_tier,
        created_at,
        last_login_at
      FROM web_customers
      WHERE email = ?
      LIMIT 1
    `)
    .bind(normalizeEmail(email))
    .first<AccountRow>();

  if (!row) {
    return null;
  }

  return toAccountSummary(row, await getPendingBalance(db, row.account_id));
}

async function updateAccountTier(db: D1Database, accountId: string): Promise<void> {
  const row = await db
    .prepare(`
      SELECT loyalty_balance
      FROM web_customers
      WHERE account_id = ?
      LIMIT 1
    `)
    .bind(accountId)
    .first<{ loyalty_balance: number }>();

  if (!row) {
    return;
  }

  await db
    .prepare(`
      UPDATE web_customers
      SET loyalty_tier = ?, updated_at = ?
      WHERE account_id = ?
    `)
    .bind(computeTier(row.loyalty_balance), new Date().toISOString(), accountId)
    .run();
}

export async function addLoyaltyTransaction(
  db: D1Database,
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
  await ensureAccountTables(db);

  const transactionId = crypto.randomUUID();
  const normalizedAmount = Math.max(0, Math.floor(input.amount));
  const createdAt = new Date().toISOString();

  await db
    .prepare(`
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
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(
      transactionId,
      input.accountId,
      input.direction,
      normalizedAmount,
      input.reason,
      input.status,
      safeText(input.note),
      safeText(input.orderRef),
      input.expiresAt ?? null,
      createdAt,
    )
    .run();

  if (input.status === 'available' && normalizedAmount > 0) {
    const multiplier = input.direction === 'debit' ? -1 : 1;

    await db
      .prepare(`
        UPDATE web_customers
        SET loyalty_balance = loyalty_balance + ?, updated_at = ?
        WHERE account_id = ?
      `)
      .bind(normalizedAmount * multiplier, createdAt, input.accountId)
      .run();

    await updateAccountTier(db, input.accountId);
  }
}

async function createAccount(
  db: D1Database,
  input: {
    email: string;
    fullName?: string;
  },
): Promise<AccountSummary> {
  const accountId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await db
    .prepare(`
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
      VALUES (?, ?, ?, 'email', 0, 'Member', ?, ?, ?)
    `)
    .bind(
      accountId,
      normalizeEmail(input.email),
      safeText(input.fullName),
      createdAt,
      createdAt,
      createdAt,
    )
    .run();

  await addLoyaltyTransaction(db, {
    accountId,
    direction: 'credit',
    amount: WELCOME_BONUS_STARS,
    reason: 'welcome_bonus',
    status: 'available',
    note: 'Приветственный бонус за создание кабинета',
  });

  return (await getAccountById(db, accountId)) as AccountSummary;
}

async function touchLastLogin(db: D1Database, accountId: string): Promise<void> {
  await db
    .prepare(`
      UPDATE web_customers
      SET last_login_at = ?, updated_at = ?
      WHERE account_id = ?
    `)
    .bind(new Date().toISOString(), new Date().toISOString(), accountId)
    .run();
}

async function updateAccountNameIfMissing(db: D1Database, accountId: string, fullName?: string): Promise<void> {
  const normalizedFullName = safeText(fullName);

  if (!normalizedFullName) {
    return;
  }

  await db
    .prepare(`
      UPDATE web_customers
      SET
        full_name = CASE WHEN TRIM(full_name) = '' THEN ? ELSE full_name END,
        updated_at = ?
      WHERE account_id = ?
    `)
    .bind(normalizedFullName, new Date().toISOString(), accountId)
    .run();
}

async function getAccountByOAuthIdentity(
  db: D1Database,
  provider: string,
  providerUserId: string,
): Promise<AccountSummary | null> {
  await ensureAccountTables(db);

  const row = await db
    .prepare(`
      SELECT account_id
      FROM account_oauth_identities
      WHERE provider = ? AND provider_user_id = ?
      LIMIT 1
    `)
    .bind(provider, providerUserId)
    .first<OAuthIdentityRow>();

  if (!row?.account_id) {
    return null;
  }

  return getAccountById(db, row.account_id);
}

async function linkOAuthIdentity(
  db: D1Database,
  input: {
    accountId: string;
    provider: string;
    providerUserId: string;
    email: string;
  },
): Promise<void> {
  await ensureAccountTables(db);

  const identityId = crypto.randomUUID();
  const now = new Date().toISOString();

  await db
    .prepare(`
      INSERT INTO account_oauth_identities (
        identity_id,
        account_id,
        provider,
        provider_user_id,
        email,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(provider, provider_user_id)
      DO UPDATE SET
        account_id = excluded.account_id,
        email = excluded.email,
        updated_at = excluded.updated_at
    `)
    .bind(identityId, input.accountId, input.provider, input.providerUserId, normalizeEmail(input.email), now, now)
    .run();
}

export async function issueLoginCode(
  db: D1Database,
  env: App.Locals['runtime']['env'],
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
  await ensureAccountTables(db);

  const email = normalizeEmail(input.email);
  const code = generateLoginCode();
  const codeId = crypto.randomUUID();
  const expiresAt = futureIsoMinutes(LOGIN_CODE_TTL_MINUTES);
  const sessionSecret = await resolveRuntimeSessionSecret(env);
  const codeHash = await hashLoginCode(sessionSecret, email, code);

  await db.batch([
    db.prepare(`
      DELETE FROM account_login_codes
      WHERE email = ? OR expires_at < ?
    `).bind(email, new Date().toISOString()),
    db.prepare(`
      INSERT INTO account_login_codes (
        code_id,
        email,
        code_hash,
        session_id,
        attempt_count,
        expires_at,
        created_at
      )
      VALUES (?, ?, ?, ?, 0, ?, ?)
    `).bind(codeId, email, codeHash, input.sessionId, expiresAt, new Date().toISOString()),
  ]);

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

export async function verifyLoginCode(
  db: D1Database,
  env: App.Locals['runtime']['env'],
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
  await ensureAccountTables(db);

  const email = normalizeEmail(input.email);
  const row = await db
    .prepare(`
      SELECT
        code_id,
        email,
        code_hash,
        expires_at,
        attempt_count
      FROM account_login_codes
      WHERE email = ?
      ORDER BY created_at DESC
      LIMIT 1
    `)
    .bind(email)
    .first<LoginCodeRow>();

  if (!row) {
    throw new Error('Код не найден. Запросите новый.');
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.prepare(`DELETE FROM account_login_codes WHERE email = ?`).bind(email).run();
    throw new Error('Срок действия кода истек. Запросите новый.');
  }

  if (row.attempt_count >= MAX_CODE_ATTEMPTS) {
    await db.prepare(`DELETE FROM account_login_codes WHERE email = ?`).bind(email).run();
    throw new Error('Слишком много попыток. Запросите новый код.');
  }

  const sessionSecret = await resolveRuntimeSessionSecret(env);
  const codeHash = await hashLoginCode(sessionSecret, email, input.code);

  if (codeHash !== row.code_hash) {
    await db
      .prepare(`
        UPDATE account_login_codes
        SET attempt_count = attempt_count + 1
        WHERE code_id = ?
      `)
      .bind(row.code_id)
      .run();

    throw new Error('Неверный код.');
  }

  const existingAccount = await getAccountByEmail(db, email);
  const account = existingAccount ?? (await createAccount(db, { email, fullName: input.fullName }));

  await touchLastLogin(db, account.id);
  await db.prepare(`DELETE FROM account_login_codes WHERE email = ?`).bind(email).run();
  await linkSessionOrdersToAccount(db, input.sessionId, account.id);

  return {
    account: (await getAccountById(db, account.id)) as AccountSummary,
    created: !existingAccount,
  };
}

export async function resolveOAuthAccount(
  db: D1Database,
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
  await ensureAccountTables(db);

  if (!input.emailVerified || !safeText(input.email)) {
    throw new Error('Provider did not return a verified email address.');
  }

  let account = await getAccountByOAuthIdentity(db, input.provider, input.providerUserId);
  let created = false;

  if (!account) {
    const existingAccount = await getAccountByEmail(db, input.email);
    account = existingAccount ?? (await createAccount(db, { email: input.email, fullName: input.fullName }));
    created = !existingAccount;
  }

  await linkOAuthIdentity(db, {
    accountId: account.id,
    provider: input.provider,
    providerUserId: input.providerUserId,
    email: input.email,
  });
  await updateAccountNameIfMissing(db, account.id, input.fullName);
  await touchLastLogin(db, account.id);
  await linkSessionOrdersToAccount(db, input.sessionId, account.id);

  return {
    account: (await getAccountById(db, account.id)) as AccountSummary,
    created,
  };
}

export async function linkSessionOrdersToAccount(db: D1Database, sessionId: string, accountId: string): Promise<void> {
  await ensureAccountTables(db);

  const { results } = await db
    .prepare(`
      SELECT intent_id, total_stars
      FROM checkout_intents
      WHERE session_id = ?
    `)
    .bind(sessionId)
    .all<{ intent_id: string; total_stars: number }>();

  await db
    .prepare(`
      UPDATE checkout_intents
      SET account_id = ?
      WHERE session_id = ? AND (account_id IS NULL OR account_id = '')
    `)
    .bind(accountId, sessionId)
    .run();

  for (const order of results) {
    await addPendingRewardForIntent(db, accountId, order.intent_id, order.total_stars);
  }
}

export async function getAccountOrders(db: D1Database, accountId: string): Promise<AccountOrder[]> {
  await ensureAccountTables(db);

  const { results } = await db
    .prepare(`
      SELECT
        intent_id,
        total_stars,
        status,
        customer_name,
        customer_contact,
        created_at,
        updated_at,
        items_json
      FROM checkout_intents
      WHERE account_id = ?
      ORDER BY created_at DESC
    `)
    .bind(accountId)
    .all<OrderRow>();

  return results.map((row) => {
    let itemCount = 0;
    const statusMeta = describeCheckoutIntentStatus(row.status);

    try {
      const items = JSON.parse(row.items_json) as Array<{ quantity?: number }>;
      itemCount = Array.isArray(items)
        ? items.reduce((sum, item) => sum + Math.max(1, Math.floor(item.quantity ?? 1)), 0)
        : 0;
    } catch {
      itemCount = 0;
    }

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

export async function getLoyaltyTransactions(db: D1Database, accountId: string): Promise<LoyaltyTransaction[]> {
  await ensureAccountTables(db);

  const { results } = await db
    .prepare(`
      SELECT
        transaction_id,
        direction,
        amount,
        reason,
        status,
        note,
        order_ref,
        created_at,
        expires_at
      FROM loyalty_transactions
      WHERE account_id = ?
      ORDER BY created_at DESC
    `)
    .bind(accountId)
    .all<LoyaltyRow>();

  return results.map((row) => ({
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

export async function getAccountDashboard(db: D1Database, accountId: string): Promise<AccountDashboard | null> {
  const account = await getAccountById(db, accountId);

  if (!account) {
    return null;
  }

  const [recentOrders, recentTransactions] = await Promise.all([
    getAccountOrders(db, accountId),
    getLoyaltyTransactions(db, accountId),
  ]);

  return {
    account,
    recentOrders: recentOrders.slice(0, 5),
    recentTransactions: recentTransactions.slice(0, 5),
    totalOrders: recentOrders.length,
  };
}

export async function updateAccountProfile(
  db: D1Database,
  accountId: string,
  input: {
    fullName?: string;
    phone?: string;
    telegramHandle?: string;
    preferredContact?: string;
  },
): Promise<AccountSummary | null> {
  await ensureAccountTables(db);

  const preferredContact =
    input.preferredContact === 'telegram' || input.preferredContact === 'phone'
      ? input.preferredContact
      : 'email';

  await db
    .prepare(`
      UPDATE web_customers
      SET
        full_name = ?,
        phone = ?,
        telegram_handle = ?,
        preferred_contact = ?,
        updated_at = ?
      WHERE account_id = ?
    `)
    .bind(
      safeText(input.fullName),
      safeText(input.phone),
      safeText(input.telegramHandle),
      preferredContact,
      new Date().toISOString(),
      accountId,
    )
    .run();

  return getAccountById(db, accountId);
}

export async function addPendingRewardForIntent(
  db: D1Database,
  accountId: string,
  intentId: string,
  totalStars: number,
): Promise<void> {
  await ensureAccountTables(db);

  const rewardAmount = Math.max(5, Math.round(totalStars * 0.05));
  const existing = await db
    .prepare(`
      SELECT transaction_id
      FROM loyalty_transactions
      WHERE account_id = ? AND order_ref = ? AND reason = 'checkout_pending'
      LIMIT 1
    `)
    .bind(accountId, intentId)
    .first<{ transaction_id: string }>();

  if (existing) {
    return;
  }

  await addLoyaltyTransaction(db, {
    accountId,
    direction: 'credit',
    amount: rewardAmount,
    reason: 'checkout_pending',
    status: 'pending',
    note: 'Ожидает подтверждения заказа',
    orderRef: intentId,
  });
}
