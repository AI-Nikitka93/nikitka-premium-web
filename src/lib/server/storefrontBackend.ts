import {
  addPendingRewardForIntent,
  getAccountById,
  getAccountDashboard,
  getAccountOrders,
  getLoyaltyTransactions,
  issueLoginCode,
  normalizeEmail,
  resolveOAuthAccount,
  updateAccountProfile,
  verifyLoginCode,
  type AccountDashboard,
  type AccountOrder,
  type AccountSummary,
  type LoyaltyTransaction,
} from './account';
import {
  createCheckoutIntent,
  getCheckoutIntentForViewer,
  notifyCheckoutIntent,
  type CheckoutIntentInput,
  type CheckoutIntentNotificationResult,
  type CheckoutIntentRecord,
  type CheckoutIntentSummary,
} from './checkoutIntent';
import {
  addNeonPendingRewardForIntent,
  createNeonCheckoutIntent,
  getNeonAccountById,
  getNeonAccountDashboard,
  getNeonAccountOrders,
  getNeonCheckoutIntentForViewer,
  getNeonLoyaltyTransactions,
  issueNeonLoginCode,
  notifyNeonCheckoutIntent,
  resolveNeonOAuthAccount,
  updateNeonAccountProfile,
  verifyNeonLoginCode,
} from './neonStore';
import { getNeonDatabaseUrl, resolveServerEnv } from './serverEnv';

function resolveD1Database(locals?: App.Locals | null) {
  return locals?.runtime?.env?.DB ?? null;
}

function requireNeonDatabaseUrl(locals?: App.Locals | null): string {
  const connectionString = getNeonDatabaseUrl(locals);

  if (!connectionString) {
    throw new Error('Database is not configured.');
  }

  return connectionString;
}

export function hasStorefrontDatabase(locals?: App.Locals | null): boolean {
  return Boolean(resolveD1Database(locals) || getNeonDatabaseUrl(locals));
}

export function normalizeAccountEmail(email: string): string {
  return normalizeEmail(email);
}

export async function resolveAccountByIdForLocals(
  locals: App.Locals,
  accountId: string | null | undefined,
): Promise<AccountSummary | null> {
  if (!accountId) {
    return null;
  }

  const d1 = resolveD1Database(locals);

  if (d1) {
    return getAccountById(d1, accountId);
  }

  return getNeonAccountById(requireNeonDatabaseUrl(locals), accountId);
}

export async function issueLoginCodeForLocals(
  locals: App.Locals,
  input: {
    email: string;
    sessionId: string;
    allowPreview?: boolean;
  },
) {
  const d1 = resolveD1Database(locals);

  if (d1 && locals.runtime?.env) {
    return issueLoginCode(d1, locals.runtime.env, input);
  }

  return issueNeonLoginCode(requireNeonDatabaseUrl(locals), resolveServerEnv(locals), input);
}

export async function verifyLoginCodeForLocals(
  locals: App.Locals,
  input: {
    email: string;
    code: string;
    sessionId: string;
    fullName?: string;
  },
) {
  const d1 = resolveD1Database(locals);

  if (d1 && locals.runtime?.env) {
    return verifyLoginCode(d1, locals.runtime.env, input);
  }

  return verifyNeonLoginCode(requireNeonDatabaseUrl(locals), resolveServerEnv(locals), input);
}

export async function resolveOAuthAccountForLocals(
  locals: App.Locals,
  input: {
    provider: string;
    providerUserId: string;
    email: string;
    emailVerified: boolean;
    fullName?: string;
    sessionId: string;
  },
) {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return resolveOAuthAccount(d1, input);
  }

  return resolveNeonOAuthAccount(requireNeonDatabaseUrl(locals), input);
}

export async function getAccountDashboardForLocals(
  locals: App.Locals,
  accountId: string,
): Promise<AccountDashboard | null> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return getAccountDashboard(d1, accountId);
  }

  return getNeonAccountDashboard(requireNeonDatabaseUrl(locals), accountId);
}

export async function getAccountOrdersForLocals(
  locals: App.Locals,
  accountId: string,
): Promise<AccountOrder[]> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return getAccountOrders(d1, accountId);
  }

  return getNeonAccountOrders(requireNeonDatabaseUrl(locals), accountId);
}

export async function getLoyaltyTransactionsForLocals(
  locals: App.Locals,
  accountId: string,
): Promise<LoyaltyTransaction[]> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return getLoyaltyTransactions(d1, accountId);
  }

  return getNeonLoyaltyTransactions(requireNeonDatabaseUrl(locals), accountId);
}

export async function updateAccountProfileForLocals(
  locals: App.Locals,
  accountId: string,
  input: {
    fullName?: string;
    phone?: string;
    telegramHandle?: string;
    preferredContact?: string;
  },
): Promise<AccountSummary | null> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return updateAccountProfile(d1, accountId, input);
  }

  return updateNeonAccountProfile(requireNeonDatabaseUrl(locals), accountId, input);
}

export async function createCheckoutIntentForLocals(
  locals: App.Locals,
  input: CheckoutIntentInput,
): Promise<CheckoutIntentRecord> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return createCheckoutIntent(d1, input);
  }

  return createNeonCheckoutIntent(requireNeonDatabaseUrl(locals), input);
}

export async function addPendingRewardForIntentForLocals(
  locals: App.Locals,
  accountId: string,
  intentId: string,
  totalStars: number,
): Promise<void> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    await addPendingRewardForIntent(d1, accountId, intentId, totalStars);
    return;
  }

  await addNeonPendingRewardForIntent(requireNeonDatabaseUrl(locals), accountId, intentId, totalStars);
}

export async function getCheckoutIntentForViewerForLocals(
  locals: App.Locals,
  intentId: string,
  viewer: {
    sessionId: string;
    accountId?: string | null;
  },
): Promise<CheckoutIntentSummary | null> {
  const d1 = resolveD1Database(locals);

  if (d1) {
    return getCheckoutIntentForViewer(d1, intentId, viewer);
  }

  return getNeonCheckoutIntentForViewer(requireNeonDatabaseUrl(locals), intentId, viewer);
}

export async function notifyCheckoutIntentForLocals(
  locals: App.Locals,
  record: CheckoutIntentRecord,
): Promise<CheckoutIntentNotificationResult> {
  const d1 = resolveD1Database(locals);

  if (d1 && locals.runtime?.env) {
    return notifyCheckoutIntent(locals.runtime.env, record);
  }

  return notifyNeonCheckoutIntent(resolveServerEnv(locals), record);
}
