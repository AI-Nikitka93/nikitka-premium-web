import type { ServerEnv } from './serverEnv';

export type OAuthProvider = 'google' | 'github';

export interface OAuthProfile {
  provider: OAuthProvider;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  avatarUrl: string;
}

function requireEnvValue(value: string | undefined, field: string): string {
  const normalized = value?.trim();

  if (!normalized) {
    throw new Error(`${field} is not configured.`);
  }

  return normalized;
}

function getCallbackUrl(requestUrl: string): string {
  const url = new URL(requestUrl);
  url.search = '';
  url.hash = '';

  return url.toString();
}

export function isOAuthProvider(value: string | undefined | null): value is OAuthProvider {
  return value === 'google' || value === 'github';
}

export function buildOAuthAuthorizationUrl(
  provider: OAuthProvider,
  env: ServerEnv,
  requestUrl: string,
  state: string,
  nonce: string,
): string {
  const callbackUrl = getCallbackUrl(requestUrl);

  if (provider === 'google') {
    const clientId = requireEnvValue(env.GOOGLE_CLIENT_ID, 'GOOGLE_CLIENT_ID');
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');

    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', callbackUrl);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', state);
    url.searchParams.set('nonce', nonce);
    url.searchParams.set('prompt', 'select_account');

    return url.toString();
  }

  const clientId = requireEnvValue(env.GITHUB_CLIENT_ID, 'GITHUB_CLIENT_ID');
  const url = new URL('https://github.com/login/oauth/authorize');

  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', callbackUrl);
  url.searchParams.set('scope', 'read:user user:email');
  url.searchParams.set('state', state);

  return url.toString();
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text();

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(text || `Unexpected HTTP ${response.status}`);
  }
}

async function exchangeGoogleCode(env: ServerEnv, requestUrl: string, code: string): Promise<OAuthProfile> {
  const clientId = requireEnvValue(env.GOOGLE_CLIENT_ID, 'GOOGLE_CLIENT_ID');
  const clientSecret = requireEnvValue(env.GOOGLE_CLIENT_SECRET, 'GOOGLE_CLIENT_SECRET');
  const callbackUrl = getCallbackUrl(requestUrl);

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: callbackUrl,
    }),
  });

  const tokenData = await parseJsonResponse<{
    access_token?: string;
    error?: string;
    error_description?: string;
  }>(tokenResponse);

  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || 'Google token exchange failed.');
  }

  const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });
  const profileData = await parseJsonResponse<{
    sub?: string;
    email?: string;
    email_verified?: boolean | string;
    name?: string;
    picture?: string;
  }>(profileResponse);

  if (!profileResponse.ok || !profileData.sub || !profileData.email) {
    throw new Error('Google did not return a valid user profile.');
  }

  return {
    provider: 'google',
    providerUserId: profileData.sub,
    email: profileData.email,
    emailVerified:
      profileData.email_verified === true ||
      profileData.email_verified === 'true',
    fullName: profileData.name?.trim() || '',
    avatarUrl: profileData.picture?.trim() || '',
  };
}

async function exchangeGithubCode(env: ServerEnv, requestUrl: string, code: string): Promise<OAuthProfile> {
  const clientId = requireEnvValue(env.GITHUB_CLIENT_ID, 'GITHUB_CLIENT_ID');
  const clientSecret = requireEnvValue(env.GITHUB_CLIENT_SECRET, 'GITHUB_CLIENT_SECRET');
  const callbackUrl = getCallbackUrl(requestUrl);

  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: callbackUrl,
    }),
  });

  const tokenData = await parseJsonResponse<{
    access_token?: string;
    error?: string;
    error_description?: string;
  }>(tokenResponse);

  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || 'GitHub token exchange failed.');
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${tokenData.access_token}`,
    'User-Agent': 'NIKITKA-PREMIUM-Storefront',
  };
  const profileResponse = await fetch('https://api.github.com/user', { headers });
  const profileData = await parseJsonResponse<{
    id?: number;
    name?: string;
    login?: string;
    avatar_url?: string;
  }>(profileResponse);

  if (!profileResponse.ok || !profileData.id) {
    throw new Error('GitHub did not return a valid user profile.');
  }

  const emailResponse = await fetch('https://api.github.com/user/emails', { headers });
  const emailData = await parseJsonResponse<
    Array<{
      email?: string;
      primary?: boolean;
      verified?: boolean;
    }>
  >(emailResponse);

  const verifiedEmail =
    emailData.find((entry) => entry.primary && entry.verified && entry.email)?.email ||
    emailData.find((entry) => entry.verified && entry.email)?.email ||
    '';

  if (!verifiedEmail) {
    throw new Error('GitHub account must have a verified email address.');
  }

  return {
    provider: 'github',
    providerUserId: String(profileData.id),
    email: verifiedEmail,
    emailVerified: true,
    fullName: profileData.name?.trim() || profileData.login?.trim() || '',
    avatarUrl: profileData.avatar_url?.trim() || '',
  };
}

export async function exchangeOAuthCodeForProfile(
  provider: OAuthProvider,
  env: ServerEnv,
  requestUrl: string,
  code: string,
): Promise<OAuthProfile> {
  if (provider === 'google') {
    return exchangeGoogleCode(env, requestUrl, code);
  }

  return exchangeGithubCode(env, requestUrl, code);
}
