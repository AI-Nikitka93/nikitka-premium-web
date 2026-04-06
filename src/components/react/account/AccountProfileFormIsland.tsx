import { useState } from 'react';

import {
  logoutDemoAccount,
  type DemoPreferredContact,
  updateDemoAccountProfile,
} from '../../../lib/demoStorefront';

interface AccountProfile {
  fullName: string;
  email: string;
  phone: string;
  telegramHandle: string;
  preferredContact: 'email' | 'telegram' | 'phone';
}

interface AccountProfileFormIslandProps {
  account: AccountProfile;
  mode?: 'api' | 'demo';
}

export default function AccountProfileFormIsland({
  account,
  mode = 'api',
}: AccountProfileFormIslandProps) {
  const [fullName, setFullName] = useState(account.fullName);
  const [phone, setPhone] = useState(account.phone);
  const [telegramHandle, setTelegramHandle] = useState(account.telegramHandle);
  const [preferredContact, setPreferredContact] = useState(account.preferredContact);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    setIsSaving(true);
    setMessage('');
    setErrorMessage('');

    try {
      if (mode === 'demo') {
        updateDemoAccountProfile({
          fullName,
          phone,
          telegramHandle,
          preferredContact: preferredContact as DemoPreferredContact,
        });
      } else {
        const response = await fetch('/api/account/profile', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            fullName,
            phone,
            telegramHandle,
            preferredContact,
          }),
        });

        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Не удалось сохранить профиль.');
        }

        const data = (await response.json()) as { ok: boolean; error?: string };

        if (!data.ok) {
          throw new Error(data.error || 'Не удалось сохранить профиль.');
        }
      }

      setMessage('Профиль обновлен.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Не удалось сохранить профиль.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    if (mode === 'demo') {
      logoutDemoAccount();
    } else {
      await fetch('/api/account/logout', { method: 'POST' });
    }

    window.location.href = '/';
  }

  return (
    <form className="space-y-5 rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8" onSubmit={handleSubmit}>
      <div>
        <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Профиль</p>
        <h2 className="mt-3 font-display text-h1 font-semibold text-text-primary">Личные данные</h2>
        <p className="mt-3 text-ui text-text-secondary">Email для входа: {account.email}</p>
      </div>

      <label className="block">
        <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Имя</span>
        <input
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary"
        />
      </label>

      <label className="block">
        <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Телефон</span>
        <input
          type="text"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary"
        />
      </label>

      <label className="block">
        <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Telegram</span>
        <input
          type="text"
          value={telegramHandle}
          onChange={(event) => setTelegramHandle(event.target.value)}
          placeholder="@username"
          className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary"
        />
      </label>

      <label className="block">
        <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Предпочтительный контакт</span>
        <select
          value={preferredContact}
          onChange={(event) => setPreferredContact(event.target.value as 'email' | 'telegram' | 'phone')}
          className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-canvas px-4 text-ui text-text-primary"
        >
          <option value="email">Email</option>
          <option value="telegram">Telegram</option>
          <option value="phone">Телефон</option>
        </select>
      </label>

      {message && <p className="text-caption text-brand-ai">{message}</p>}
      {errorMessage && <p className="text-caption text-status-danger">{errorMessage}</p>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={isSaving}
          className={`focus-ring inline-flex h-control-lg items-center justify-center rounded-pill px-5 text-ui font-medium transition duration-base ease-signature ${
            isSaving
              ? 'cursor-not-allowed border border-border-strong bg-surface-2 text-text-muted'
              : 'border border-transparent bg-brand text-text-primary shadow-accent hover:-translate-y-px hover:bg-brand-hover'
          }`}
        >
          {isSaving ? 'Сохраняю...' : 'Сохранить'}
        </button>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
        >
          Выйти
        </button>
      </div>
    </form>
  );
}
