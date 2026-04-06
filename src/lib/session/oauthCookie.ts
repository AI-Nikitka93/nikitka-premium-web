const encoder = new TextEncoder();
const decoder = new TextDecoder();
const signingKeyCache = new Map<string, Promise<CryptoKey>>();

export const OAUTH_STATE_COOKIE_NAME = '__Host-nik_oauth';
export const OAUTH_STATE_COOKIE_MAX_AGE = 60 * 10;

export const OAUTH_STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: OAUTH_STATE_COOKIE_MAX_AGE,
} as const;

export interface OAuthStatePayload {
  provider: string;
  state: string;
  returnTo: string;
  nonce: string;
  createdAt: string;
}

function getNormalizedSecret(secret: string): string {
  const normalized = secret.trim();

  if (normalized.length < 32) {
    throw new Error('SESSION_COOKIE_SECRET must be at least 32 characters long.');
  }

  return normalized;
}

function encodeBase64Url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}

function decodeBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(`${normalized}${padding}`);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }

  let mismatch = 0;

  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left[index] ^ right[index];
  }

  return mismatch === 0;
}

async function getSigningKey(secret: string): Promise<CryptoKey> {
  const normalizedSecret = getNormalizedSecret(secret);
  const cached = signingKeyCache.get(normalizedSecret);

  if (cached) {
    return cached;
  }

  const keyPromise = crypto.subtle.importKey(
    'raw',
    encoder.encode(normalizedSecret),
    {
      name: 'HMAC',
      hash: 'SHA-256',
    },
    false,
    ['sign'],
  );

  signingKeyCache.set(normalizedSecret, keyPromise);

  try {
    return await keyPromise;
  } catch (error) {
    signingKeyCache.delete(normalizedSecret);
    throw error;
  }
}

async function signPayload(payload: string, secret: string): Promise<string> {
  const key = await getSigningKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));

  return encodeBase64Url(new Uint8Array(signature));
}

export function getOAuthStateCookieOptions(requestUrl?: string) {
  if (!requestUrl) {
    return OAUTH_STATE_COOKIE_OPTIONS;
  }

  const url = new URL(requestUrl);
  const isLocal = url.hostname === '127.0.0.1' || url.hostname === 'localhost';

  return {
    ...OAUTH_STATE_COOKIE_OPTIONS,
    secure: !isLocal && url.protocol === 'https:',
  } as const;
}

export async function createSignedOAuthStateCookie(
  secret: string,
  payload: Omit<OAuthStatePayload, 'createdAt'>,
): Promise<{
  cookieValue: string;
  payload: OAuthStatePayload;
}> {
  const fullPayload: OAuthStatePayload = {
    ...payload,
    createdAt: new Date().toISOString(),
  };
  const encodedPayload = encodeBase64Url(encoder.encode(JSON.stringify(fullPayload)));
  const signature = await signPayload(encodedPayload, secret);

  return {
    cookieValue: `${encodedPayload}.${signature}`,
    payload: fullPayload,
  };
}

export async function verifyOAuthStateCookie(
  cookieValue: string | null | undefined,
  secret: string,
): Promise<{
  valid: boolean;
  payload: OAuthStatePayload | null;
  reason: 'valid' | 'missing' | 'malformed' | 'signature' | 'expired' | 'error';
}> {
  if (!cookieValue) {
    return {
      valid: false,
      payload: null,
      reason: 'missing',
    };
  }

  try {
    const [encodedPayload, encodedSignature] = cookieValue.split('.');

    if (!encodedPayload || !encodedSignature) {
      return {
        valid: false,
        payload: null,
        reason: 'malformed',
      };
    }

    const expectedSignature = await signPayload(encodedPayload, secret);

    if (!constantTimeEqual(decodeBase64Url(encodedSignature), decodeBase64Url(expectedSignature))) {
      return {
        valid: false,
        payload: null,
        reason: 'signature',
      };
    }

    const payload = JSON.parse(decoder.decode(decodeBase64Url(encodedPayload))) as OAuthStatePayload;
    const createdAt = new Date(payload.createdAt).getTime();

    if (!payload.provider || !payload.state || !payload.returnTo || !payload.nonce || Number.isNaN(createdAt)) {
      return {
        valid: false,
        payload: null,
        reason: 'malformed',
      };
    }

    if (Date.now() - createdAt > OAUTH_STATE_COOKIE_MAX_AGE * 1000) {
      return {
        valid: false,
        payload: null,
        reason: 'expired',
      };
    }

    return {
      valid: true,
      payload,
      reason: 'valid',
    };
  } catch {
    return {
      valid: false,
      payload: null,
      reason: 'error',
    };
  }
}
