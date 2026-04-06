/// <reference types="astro/client" />

import type { D1Database, KVNamespace } from '@cloudflare/workers-types';
import type { Runtime } from '@astrojs/cloudflare';
import type { AccountSummary } from './lib/server/account';

interface CloudflareRuntimeEnv {
  DB: D1Database;
  SESSION: KVNamespace;
  SESSION_COOKIE_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  OPENROUTER_FALLBACK_MODELS?: string;
  BOT_TOKEN?: string;
  BOT_TITLE?: string;
  ADMIN_CHAT_ID?: string;
  ADMIN_HANDLE?: string;
  WORKER_PUBLIC_URL?: string;
  SITE_URL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
}

interface SessionLocals {
  id: string;
  isNew: boolean;
  wasInvalid: boolean;
  cookieName: '__Host-nik_sid';
}

interface AccountLocals {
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
  cookieName: '__Host-nik_aid';
}

interface ImportMetaEnv {
  readonly SESSION_COOKIE_SECRET?: string;
  readonly GOOGLE_CLIENT_ID?: string;
  readonly GOOGLE_CLIENT_SECRET?: string;
  readonly GITHUB_CLIENT_ID?: string;
  readonly GITHUB_CLIENT_SECRET?: string;
  readonly OPENROUTER_API_KEY?: string;
  readonly OPENROUTER_MODEL?: string;
  readonly OPENROUTER_FALLBACK_MODELS?: string;
  readonly BOT_TOKEN?: string;
  readonly BOT_TITLE?: string;
  readonly ADMIN_CHAT_ID?: string;
  readonly ADMIN_HANDLE?: string;
  readonly WORKER_PUBLIC_URL?: string;
  readonly SITE_URL?: string;
  readonly RESEND_API_KEY?: string;
  readonly RESEND_FROM_EMAIL?: string;
}

declare global {
  namespace App {
    interface Locals {
      runtime: Runtime<CloudflareRuntimeEnv>['runtime'];
      session: SessionLocals;
      account: AccountLocals | null;
    }
  }
}

export {};
