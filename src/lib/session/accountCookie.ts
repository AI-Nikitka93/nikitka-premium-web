import {
  buildSessionCookieValue,
  signSessionId,
  verifySessionCookie,
} from './cookie';

export const ACCOUNT_COOKIE_NAME = '__Host-nik_aid';
export const ACCOUNT_COOKIE_MAX_AGE = 60 * 60 * 24 * 90;

export const ACCOUNT_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: ACCOUNT_COOKIE_MAX_AGE,
} as const;

export function getAccountCookieOptions(requestUrl?: string) {
  if (!requestUrl) {
    return ACCOUNT_COOKIE_OPTIONS;
  }

  const url = new URL(requestUrl);
  const isLocal =
    url.hostname === '127.0.0.1' ||
    url.hostname === 'localhost';

  return {
    ...ACCOUNT_COOKIE_OPTIONS,
    secure: !isLocal && url.protocol === 'https:',
  } as const;
}

export interface AccountCookiePayload {
  accountId: string;
  cookieValue: string;
}

export async function createSignedAccountCookie(accountId: string, secret: string): Promise<AccountCookiePayload> {
  const encodedSignature = await signSessionId(accountId, secret);

  return {
    accountId,
    cookieValue: buildSessionCookieValue(accountId, encodedSignature),
  };
}

export async function verifyAccountCookie(cookieValue: string | null | undefined, secret: string): Promise<{
  valid: boolean;
  accountId: string | null;
  reason: 'valid' | 'missing' | 'malformed' | 'signature' | 'error';
}> {
  const verification = await verifySessionCookie(cookieValue, secret);

  return {
    valid: verification.valid,
    accountId: verification.sessionId,
    reason: verification.reason,
  };
}
