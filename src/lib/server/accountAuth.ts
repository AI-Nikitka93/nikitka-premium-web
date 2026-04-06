import type { D1Database } from '@cloudflare/workers-types';

import {
  getAccountById,
  issueLoginCode,
  verifyLoginCode,
  type AccountSummary,
} from './account';

export async function resolveAuthenticatedAccount(
  db: D1Database,
  accountId: string | null | undefined,
): Promise<AccountSummary | null> {
  if (!accountId) {
    return null;
  }

  return getAccountById(db, accountId);
}

export { issueLoginCode, verifyLoginCode };
