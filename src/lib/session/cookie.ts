export const SESSION_COOKIE_NAME = '__Host-nik_sid';
export const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const signingKeyCache = new Map<string, Promise<CryptoKey>>();

export interface SessionCookiePayload {
  sessionId: string;
  cookieValue: string;
}

export interface SessionVerificationResult {
  valid: boolean;
  sessionId: string | null;
  reason: 'valid' | 'missing' | 'malformed' | 'signature' | 'error';
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: SESSION_COOKIE_MAX_AGE,
} as const;

export function getSessionCookieOptions(requestUrl?: string) {
  if (!requestUrl) {
    return SESSION_COOKIE_OPTIONS;
  }

  const url = new URL(requestUrl);
  const isLocal =
    url.hostname === '127.0.0.1' ||
    url.hostname === 'localhost';

  return {
    ...SESSION_COOKIE_OPTIONS,
    secure: !isLocal && url.protocol === 'https:',
  } as const;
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

function normalizeSecret(secret: string): string {
  const normalized = secret.trim();

  if (normalized.length < 32) {
    throw new Error('SESSION_COOKIE_SECRET must be at least 32 characters long.');
  }

  return normalized;
}

async function getSigningKey(secret: string): Promise<CryptoKey> {
  const normalizedSecret = normalizeSecret(secret);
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
    ['sign', 'verify'],
  );

  signingKeyCache.set(normalizedSecret, keyPromise);

  try {
    return await keyPromise;
  } catch (error) {
    signingKeyCache.delete(normalizedSecret);
    throw new Error(
      `Failed to import session signing key: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

export function generateSessionId(): string {
  try {
    return crypto.randomUUID();
  } catch (error) {
    throw new Error(
      `Failed to generate session UUID: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

export async function signSessionId(sessionId: string, secret: string): Promise<string> {
  try {
    if (!UUID_PATTERN.test(sessionId)) {
      throw new Error('Session ID must be a valid UUID.');
    }

    const key = await getSigningKey(secret);
    const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(sessionId));

    return encodeBase64Url(new Uint8Array(signatureBuffer));
  } catch (error) {
    throw new Error(
      `Failed to sign session ID: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

export function encodeSessionId(sessionId: string): string {
  return encodeBase64Url(encoder.encode(sessionId));
}

export function decodeSessionId(encodedSessionId: string): string {
  try {
    return decoder.decode(decodeBase64Url(encodedSessionId));
  } catch (error) {
    throw new Error(
      `Failed to decode session ID: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

export function buildSessionCookieValue(sessionId: string, encodedSignature: string): string {
  return `${encodeSessionId(sessionId)}.${encodedSignature}`;
}

export async function createSignedSessionCookie(secret: string): Promise<SessionCookiePayload> {
  try {
    const sessionId = generateSessionId();
    const encodedSignature = await signSessionId(sessionId, secret);

    return {
      sessionId,
      cookieValue: buildSessionCookieValue(sessionId, encodedSignature),
    };
  } catch (error) {
    throw new Error(
      `Failed to create signed session cookie: ${error instanceof Error ? error.message : 'Unknown error'}`,
    );
  }
}

export async function verifySessionCookie(
  cookieValue: string | null | undefined,
  secret: string,
): Promise<SessionVerificationResult> {
  if (!cookieValue) {
    return {
      valid: false,
      sessionId: null,
      reason: 'missing',
    };
  }

  try {
    const segments = cookieValue.split('.');

    if (segments.length !== 2 || !segments[0] || !segments[1]) {
      return {
        valid: false,
        sessionId: null,
        reason: 'malformed',
      };
    }

    const [encodedSessionId, encodedSignature] = segments;
    const sessionId = decodeSessionId(encodedSessionId);

    if (!UUID_PATTERN.test(sessionId)) {
      return {
        valid: false,
        sessionId: null,
        reason: 'malformed',
      };
    }

    const expectedSignature = await signSessionId(sessionId, secret);
    const providedSignatureBytes = decodeBase64Url(encodedSignature);
    const expectedSignatureBytes = decodeBase64Url(expectedSignature);

    if (!constantTimeEqual(providedSignatureBytes, expectedSignatureBytes)) {
      return {
        valid: false,
        sessionId: null,
        reason: 'signature',
      };
    }

    return {
      valid: true,
      sessionId,
      reason: 'valid',
    };
  } catch {
    return {
      valid: false,
      sessionId: null,
      reason: 'error',
    };
  }
}
