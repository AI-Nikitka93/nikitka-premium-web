const SESSION_SECRET_KV_KEY = '__config:session_secret';

function createGeneratedSessionSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function resolveRuntimeSessionSecret(
  env: Pick<App.Locals['runtime']['env'], 'SESSION' | 'SESSION_COOKIE_SECRET'>,
): Promise<string> {
  if (env.SESSION_COOKIE_SECRET) {
    return env.SESSION_COOKIE_SECRET;
  }

  const existing = await env.SESSION.get(SESSION_SECRET_KV_KEY);

  if (existing) {
    return existing;
  }

  const generated = createGeneratedSessionSecret();
  await env.SESSION.put(SESSION_SECRET_KV_KEY, generated);

  return generated;
}
