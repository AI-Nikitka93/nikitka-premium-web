import { useEffect, useState } from 'react';

import {
  getDemoAccount,
  requestDemoLoginCode,
  verifyDemoLoginCode,
} from '../../../lib/demoStorefront';

interface RequestCodeResponse {
  ok: boolean;
  delivery?: 'email' | 'preview';
  previewCode?: string;
  error?: string;
}

interface VerifyCodeResponse {
  ok: boolean;
  error?: string;
}

interface AccountAuthIslandProps {
  googleEnabled?: boolean;
  githubEnabled?: boolean;
}

export default function AccountAuthIsland({
  googleEnabled = false,
  githubEnabled = false,
}: AccountAuthIslandProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [helperMessage, setHelperMessage] = useState('');
  const [previewCode, setPreviewCode] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function checkExistingAccount() {
      try {
        const response = await fetch('/api/account/me');

        if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
          const data = (await response.json()) as { ok: boolean; account?: { id?: string } | null };

          if (!cancelled && data.ok && data.account?.id) {
            window.location.href = '/account';
            return;
          }
        }
      } catch (error) {
        console.error('Failed to check live account session.', error);
      }

      if (!cancelled && getDemoAccount()) {
        window.location.href = '/account';
      }
    }

    void checkExistingAccount();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const oauthError = new URLSearchParams(window.location.search).get('oauth_error');

    if (oauthError) {
      setErrorMessage(oauthError);
    }
  }, []);

  async function handleRequestCode(event: { preventDefault: () => void }) {
    event.preventDefault();

    if (!email.trim()) {
      setErrorMessage('Введите email.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/account/request-code', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        const data = (await response.json()) as RequestCodeResponse;

        if (!data.ok) {
          setErrorMessage(data.error || 'Не удалось отправить код.');
          return;
        }

        setStep('code');
        setHelperMessage(
          data.delivery === 'preview'
            ? 'Demo-режим: код показан ниже. Можно войти сразу без письма.'
            : 'Мы отправили код на ваш email.',
        );
        setPreviewCode(data.previewCode ?? '');
      } else {
        const demoResult = requestDemoLoginCode(email, fullName);
        setStep('code');
        setHelperMessage('Demo-режим: код показан ниже и работает только в этом браузере.');
        setPreviewCode(demoResult.previewCode);
      }
    } catch (error) {
      console.error('Falling back to demo login flow.', error);

      try {
        const demoResult = requestDemoLoginCode(email, fullName);
        setStep('code');
        setHelperMessage('Demo-режим: код показан ниже и работает только в этом браузере.');
        setPreviewCode(demoResult.previewCode);
      } catch (demoError) {
        setErrorMessage(demoError instanceof Error ? demoError.message : 'Не удалось отправить код.');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerifyCode(event: { preventDefault: () => void }) {
    event.preventDefault();

    if (!code.trim()) {
      setErrorMessage('Введите код.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/account/verify-code', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email,
          code,
          fullName,
        }),
      });

      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        const data = (await response.json()) as VerifyCodeResponse;

        if (!data.ok) {
          setErrorMessage(data.error || 'Не удалось подтвердить вход.');
          return;
        }

        window.location.href = '/account';
      } else {
        verifyDemoLoginCode(email, code, fullName);
        window.location.href = '/account';
      }
    } catch (error) {
      console.error('Falling back to demo verification flow.', error);

      try {
        verifyDemoLoginCode(email, code, fullName);
        window.location.href = '/account';
      } catch (demoError) {
        setErrorMessage(demoError instanceof Error ? demoError.message : 'Не удалось подтвердить вход.');
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-6 rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
      <div>
        <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Кабинет</p>
        <h2 className="mt-3 font-display text-h1 font-semibold text-text-primary">Вход без пароля</h2>
        <p className="mt-3 max-w-xl text-ui text-text-secondary">
          Введите email, получите код и откройте личный кабинет с заказами, бонусами и сохраненными данными.
        </p>
      </div>

      <section className="rounded-2xl border border-border-soft bg-surface-2 p-4">
        <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Быстрый вход</p>
        <p className="mt-2 text-ui text-text-secondary">
          Можно входить через внешние провайдеры, когда они настроены для проекта.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {googleEnabled ? (
            <a
              href="/api/account/oauth/google?next=/account"
              className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
            >
              Войти через Google
            </a>
          ) : (
            <span className="inline-flex h-control-lg items-center justify-center rounded-pill border border-border-soft bg-canvas px-5 text-ui font-medium text-text-muted">
              Google пока не настроен
            </span>
          )}
          {githubEnabled ? (
            <a
              href="/api/account/oauth/github?next=/account"
              className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
            >
              Войти через GitHub
            </a>
          ) : (
            <span className="inline-flex h-control-lg items-center justify-center rounded-pill border border-border-soft bg-canvas px-5 text-ui font-medium text-text-muted">
              GitHub пока не настроен
            </span>
          )}
        </div>
      </section>

      {step === 'email' ? (
        <form className="space-y-4" onSubmit={handleRequestCode}>
          <label className="block">
            <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary placeholder:text-text-muted"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Имя</span>
            <input
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Как к вам обращаться"
              className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary placeholder:text-text-muted"
            />
          </label>

          {errorMessage && <p className="text-caption text-status-danger">{errorMessage}</p>}

          <button
            type="submit"
            disabled={isLoading}
            className={`focus-ring inline-flex h-control-lg w-full items-center justify-center rounded-pill px-5 text-ui font-medium transition duration-base ease-signature ${
              isLoading
                ? 'cursor-not-allowed border border-border-strong bg-surface-2 text-text-muted'
                : 'border border-transparent bg-brand text-text-primary shadow-accent hover:-translate-y-px hover:bg-brand-hover'
            }`}
          >
            {isLoading ? 'Отправляю код...' : 'Получить код'}
          </button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={handleVerifyCode}>
          <div className="rounded-2xl border border-border-ai bg-surface-ai p-4 shadow-ai">
            <p className="text-caption uppercase tracking-[0.18em] text-brand-ai">Проверка</p>
            <p className="mt-2 text-ui text-text-secondary">{helperMessage}</p>
            {previewCode && (
              <p className="mt-3 font-display text-h2 font-semibold tracking-[0.18em] text-text-primary">{previewCode}</p>
            )}
          </div>

          <label className="block">
            <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Код</span>
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="6 цифр"
              className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary placeholder:text-text-muted"
            />
          </label>

          {errorMessage && <p className="text-caption text-status-danger">{errorMessage}</p>}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setCode('');
                setErrorMessage('');
              }}
              className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
            >
              Изменить email
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className={`focus-ring inline-flex h-control-lg flex-1 items-center justify-center rounded-pill px-5 text-ui font-medium transition duration-base ease-signature ${
                isLoading
                  ? 'cursor-not-allowed border border-border-strong bg-surface-2 text-text-muted'
                  : 'border border-transparent bg-brand text-text-primary shadow-accent hover:-translate-y-px hover:bg-brand-hover'
              }`}
            >
              {isLoading ? 'Проверяю...' : 'Войти'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
