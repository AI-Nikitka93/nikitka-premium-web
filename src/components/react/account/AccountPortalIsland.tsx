import { useEffect, useState } from 'react';

import AccountProfileFormIsland from './AccountProfileFormIsland';
import {
  type DemoAccountDashboard,
  type DemoAccountOrder,
  type DemoAccountSummary,
  type DemoLoyaltyTransaction,
  getDemoBonuses,
  getDemoDashboard,
  getDemoOrders,
} from '../../../lib/demoStorefront';

type PortalView = 'dashboard' | 'orders' | 'bonuses' | 'profile';
type DataSource = 'api' | 'demo';

interface DashboardResponse {
  ok: boolean;
  dashboard?: {
    account: DemoAccountSummary;
    recentOrders: DemoAccountOrder[];
    recentTransactions: DemoLoyaltyTransaction[];
    totalOrders: number;
  };
  error?: string;
}

interface OrdersResponse {
  ok: boolean;
  account?: DemoAccountSummary;
  orders?: DemoAccountOrder[];
  error?: string;
}

interface BonusesResponse {
  ok: boolean;
  account?: DemoAccountSummary;
  transactions?: DemoLoyaltyTransaction[];
  error?: string;
}

interface ProfileResponse {
  ok: boolean;
  account?: DemoAccountSummary;
  error?: string;
}

interface AccountPortalIslandProps {
  view: PortalView;
}

interface PortalState {
  isLoading: boolean;
  source: DataSource | null;
  account: DemoAccountSummary | null;
  dashboard: DemoAccountDashboard | null;
  orders: DemoAccountOrder[];
  transactions: DemoLoyaltyTransaction[];
  errorMessage: string;
}

const initialState: PortalState = {
  isLoading: true,
  source: null,
  account: null,
  dashboard: null,
  orders: [],
  transactions: [],
  errorMessage: '',
};

function isJsonResponse(response: Response): boolean {
  return response.headers.get('content-type')?.includes('application/json') ?? false;
}

function orderProgressWidth(statusCode: DemoAccountOrder['statusCode']): string {
  if (statusCode === 'new') {
    return '20%';
  }

  if (statusCode === 'awaiting_payment') {
    return '40%';
  }

  if (statusCode === 'pending' || statusCode === 'confirmed') {
    return '60%';
  }

  if (statusCode === 'shipped') {
    return '80%';
  }

  if (statusCode === 'completed') {
    return '100%';
  }

  return '20%';
}

function orderProgressTone(statusCode: DemoAccountOrder['statusCode']): string {
  if (statusCode === 'completed') {
    return 'bg-[var(--color-brand-metal)]';
  }

  if (statusCode === 'cancelled') {
    return 'bg-[rgba(191,87,83,0.72)]';
  }

  return 'bg-[var(--color-brand-ai)]';
}

async function loadApiDashboard(): Promise<PortalState | null> {
  try {
    const response = await fetch('/api/account/dashboard');

    if (response.status === 401) {
      return null;
    }

    if (!response.ok || !isJsonResponse(response)) {
      return null;
    }

    const data = (await response.json()) as DashboardResponse;

    if (!data.ok || !data.dashboard) {
      return null;
    }

    return {
      ...initialState,
      isLoading: false,
      source: 'api',
      account: data.dashboard.account,
      dashboard: data.dashboard,
      orders: data.dashboard.recentOrders,
      transactions: data.dashboard.recentTransactions,
    };
  } catch (error) {
    console.error('Failed to load account dashboard API.', error);
    return null;
  }
}

async function loadApiOrders(): Promise<PortalState | null> {
  try {
    const response = await fetch('/api/account/orders');

    if (response.status === 401) {
      return null;
    }

    if (!response.ok || !isJsonResponse(response)) {
      return null;
    }

    const data = (await response.json()) as OrdersResponse;

    if (!data.ok || !data.orders || !data.account) {
      return null;
    }

    return {
      ...initialState,
      isLoading: false,
      source: 'api',
      account: data.account,
      dashboard: null,
      orders: data.orders,
      transactions: [],
    };
  } catch (error) {
    console.error('Failed to load account orders API.', error);
    return null;
  }
}

async function loadApiBonuses(): Promise<PortalState | null> {
  try {
    const response = await fetch('/api/account/bonuses');

    if (response.status === 401) {
      return null;
    }

    if (!response.ok || !isJsonResponse(response)) {
      return null;
    }

    const data = (await response.json()) as BonusesResponse;

    if (!data.ok || !data.account || !data.transactions) {
      return null;
    }

    return {
      ...initialState,
      isLoading: false,
      source: 'api',
      account: data.account,
      dashboard: null,
      orders: [],
      transactions: data.transactions,
    };
  } catch (error) {
    console.error('Failed to load account bonuses API.', error);
    return null;
  }
}

async function loadApiProfile(): Promise<PortalState | null> {
  try {
    const response = await fetch('/api/account/profile');

    if (response.status === 401) {
      return null;
    }

    if (!response.ok || !isJsonResponse(response)) {
      return null;
    }

    const data = (await response.json()) as ProfileResponse;

    if (!data.ok || !data.account) {
      return null;
    }

    return {
      ...initialState,
      isLoading: false,
      source: 'api',
      account: data.account,
      dashboard: null,
      orders: [],
      transactions: [],
    };
  } catch (error) {
    console.error('Failed to load account profile API.', error);
    return null;
  }
}

function loadDemoState(view: PortalView): PortalState {
  if (view === 'dashboard') {
    const dashboard = getDemoDashboard();

    if (!dashboard) {
      return {
        ...initialState,
        isLoading: false,
      };
    }

    return {
      ...initialState,
      isLoading: false,
      source: 'demo',
      account: dashboard.account,
      dashboard,
      orders: dashboard.recentOrders,
      transactions: dashboard.recentTransactions,
    };
  }

  if (view === 'orders') {
    const orders = getDemoOrders();
    const dashboard = getDemoDashboard();

    return {
      ...initialState,
      isLoading: false,
      source: dashboard ? 'demo' : null,
      account: dashboard?.account ?? null,
      dashboard,
      orders,
      transactions: [],
    };
  }

  if (view === 'bonuses') {
    const bonuses = getDemoBonuses();

    return {
      ...initialState,
      isLoading: false,
      source: bonuses ? 'demo' : null,
      account: bonuses?.account ?? null,
      dashboard: null,
      orders: [],
      transactions: bonuses?.transactions ?? [],
    };
  }

  const dashboard = getDemoDashboard();

  return {
    ...initialState,
    isLoading: false,
    source: dashboard ? 'demo' : null,
    account: dashboard?.account ?? null,
    dashboard,
    orders: [],
    transactions: [],
  };
}

export default function AccountPortalIsland({ view }: AccountPortalIslandProps) {
  const [state, setState] = useState<PortalState>(initialState);

  useEffect(() => {
    let cancelled = false;

    async function loadState() {
      let nextState: PortalState | null = null;

      if (view === 'dashboard') {
        nextState = await loadApiDashboard();
      } else if (view === 'orders') {
        nextState = await loadApiOrders();
      } else if (view === 'bonuses') {
        nextState = await loadApiBonuses();
      } else {
        nextState = await loadApiProfile();
      }

      if (!nextState) {
        nextState = loadDemoState(view);
      }

      if (!cancelled) {
        setState(nextState);
      }
    }

    void loadState();

    return () => {
      cancelled = true;
    };
  }, [view]);

  if (state.isLoading) {
    return (
      <section className="mt-8 rounded-[28px] border border-border-soft bg-surface-1 p-6 text-ui text-text-secondary shadow-soft">
        Загружаю кабинет...
      </section>
    );
  }

  if (!state.account) {
    return (
      <section className="mt-8 rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
        <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Кабинет</p>
        <h2 className="mt-3 font-display text-h2 font-semibold text-text-primary">Сначала нужно войти</h2>
        <p className="mt-3 max-w-2xl text-ui text-text-secondary">
          Войдите через Google, GitHub или email-код. Если серверная БД недоступна, кабинет мягко переключится
          на локальный режим в этом браузере.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/account/sign-in"
            className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-transparent bg-brand px-6 font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
          >
            Войти в кабинет
          </a>
          <a
            href="/catalog"
            className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-6 font-medium text-text-primary shadow-soft transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
          >
            Перейти в каталог
          </a>
        </div>
      </section>
    );
  }

  if (view === 'dashboard' && state.dashboard) {
    return (
      <>
        <section className="mt-8 grid gap-5 lg:grid-cols-3">
          <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft">
            <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Доступно бонусов</p>
            <p className="mt-3 font-display text-display font-bold text-text-primary">{state.dashboard.account.loyaltyBalance} ★</p>
            <p className="mt-2 text-ui text-text-secondary">Уровень: {state.dashboard.account.loyaltyTier}</p>
          </article>
          <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft">
            <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Ожидает начисления</p>
            <p className="mt-3 font-display text-display font-bold text-text-primary">{state.dashboard.account.loyaltyPending} ★</p>
            <p className="mt-2 text-ui text-text-secondary">Начислим после подтверждения заказа.</p>
          </article>
          <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft">
            <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Заказов</p>
            <p className="mt-3 font-display text-display font-bold text-text-primary">{state.dashboard.totalOrders}</p>
            <p className="mt-2 text-ui text-text-secondary">Все заявки сохраняются в кабинете автоматически.</p>
          </article>
        </section>

        <section className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]">
          <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Последние заказы</p>
                <h2 className="mt-2 font-display text-h1 font-semibold text-text-primary">История покупок</h2>
              </div>
              <a href="/account/orders" className="text-ui text-text-secondary transition hover:text-text-primary">
                Все заказы
              </a>
            </div>

            <div className="mt-6 space-y-4">
              {state.dashboard.recentOrders.length === 0 ? (
                <div className="rounded-2xl border border-border-soft bg-surface-2 p-4 text-ui text-text-secondary">
                  Пока нет заказов. После первой заявки она появится здесь автоматически.
                </div>
              ) : (
                state.dashboard.recentOrders.map((order) => (
                  <article key={order.intentId} className="rounded-2xl border border-border-soft bg-surface-2 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Заказ {order.intentId}</p>
                        <p className="mt-2 font-medium text-text-primary">{order.itemCount} товаров</p>
                        <p className="mt-1 text-caption text-text-secondary">{order.createdAt}</p>
                        <p className="mt-2 max-w-sm text-caption text-text-muted">{order.statusDescription}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-h3 text-text-primary">{order.totalStars} ★</p>
                        <p className="mt-1 text-caption text-text-secondary">{order.status}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <a
                        href={`/order?intentId=${encodeURIComponent(order.intentId)}`}
                        className="focus-ring inline-flex h-control-md items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-4 text-caption font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                      >
                        Отследить
                      </a>
                    </div>
                  </article>
                ))
              )}
            </div>
          </article>

          <article className="rounded-[28px] border border-border-ai bg-surface-ai p-6 shadow-ai sm:p-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-caption uppercase tracking-[0.22em] text-brand-ai">Бонусы</p>
                <h2 className="mt-2 font-display text-h1 font-semibold text-text-primary">Последние начисления</h2>
              </div>
              <a href="/account/bonuses" className="text-ui text-text-secondary transition hover:text-text-primary">
                Весь баланс
              </a>
            </div>

            <div className="mt-6 space-y-4">
              {state.dashboard.recentTransactions.map((transaction) => (
                <article key={transaction.transactionId} className="rounded-2xl border border-border-soft bg-[rgba(9,17,14,0.32)] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-text-primary">{transaction.note || transaction.reason}</p>
                      <p className="mt-1 text-caption text-text-secondary">{transaction.createdAt}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-h3 text-text-primary">
                        {transaction.direction === 'debit' ? '-' : '+'}
                        {transaction.amount} ★
                      </p>
                      <p className="mt-1 text-caption text-text-secondary">{transaction.status}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </article>
        </section>
      </>
    );
  }

  if (view === 'orders') {
    return (
      <section className="mt-8 space-y-4">
        {state.orders.length === 0 ? (
          <div className="rounded-[28px] border border-border-soft bg-surface-1 p-6 text-ui text-text-secondary shadow-soft">
            Пока нет заказов. Оформите первый заказ, и он сразу появится здесь.
          </div>
        ) : (
          state.orders.map((order) => (
            <article key={order.intentId} className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Заказ {order.intentId}</p>
                  <h2 className="mt-2 font-display text-h2 font-semibold text-text-primary">{order.itemCount} товаров</h2>
                  <p className="mt-2 text-ui text-text-secondary">
                    {order.customerName} · {order.customerContact}
                  </p>
                  <p className="mt-2 max-w-2xl text-caption text-text-muted">{order.statusDescription}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-display text-h2 font-semibold text-text-primary">{order.totalStars} ★</p>
                  <p className="mt-2 text-ui text-text-secondary">{order.status}</p>
                  <p className="mt-1 text-caption text-text-muted">Создан: {order.createdAt}</p>
                  <p className="mt-1 text-caption text-text-muted">Обновлен: {order.updatedAt}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={`/order?intentId=${encodeURIComponent(order.intentId)}`}
                  className="focus-ring inline-flex h-control-md items-center justify-center rounded-pill border border-transparent bg-brand px-5 text-ui font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
                >
                  Отследить заказ
                </a>
                <a
                  href="/catalog"
                  className="focus-ring inline-flex h-control-md items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-5 text-ui font-medium text-text-primary shadow-soft transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                >
                  Собрать новый
                </a>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2">
                <div
                  className={`h-full rounded-full ${orderProgressTone(order.statusCode)}`}
                  style={{ width: orderProgressWidth(order.statusCode) }}
                />
              </div>
            </article>
          ))
        )}
      </section>
    );
  }

  if (view === 'bonuses') {
    return (
      <>
        <section className="mt-8 grid gap-5 lg:grid-cols-3">
          <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft">
            <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Доступно</p>
            <p className="mt-3 font-display text-display font-bold text-text-primary">{state.account.loyaltyBalance} ★</p>
          </article>
          <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft">
            <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Ожидает</p>
            <p className="mt-3 font-display text-display font-bold text-text-primary">{state.account.loyaltyPending} ★</p>
          </article>
          <article className="rounded-[28px] border border-border-ai bg-surface-ai p-6 shadow-ai">
            <p className="text-caption uppercase tracking-[0.18em] text-brand-ai">Уровень</p>
            <p className="mt-3 font-display text-display font-bold text-text-primary">{state.account.loyaltyTier}</p>
          </article>
        </section>

        <section className="mt-8 space-y-4">
          {state.transactions.map((transaction) => (
            <article key={transaction.transactionId} className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium text-text-primary">{transaction.note || transaction.reason}</p>
                  <p className="mt-2 text-ui text-text-secondary">{transaction.reason}</p>
                  <p className="mt-1 text-caption text-text-muted">{transaction.createdAt}</p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-display text-h2 font-semibold text-text-primary">
                    {transaction.direction === 'debit' ? '-' : '+'}
                    {transaction.amount} ★
                  </p>
                  <p className="mt-2 text-ui text-text-secondary">{transaction.status}</p>
                </div>
              </div>
            </article>
          ))}
        </section>
      </>
    );
  }

  return (
    <section className="mt-8">
      <AccountProfileFormIsland account={state.account} mode={state.source ?? 'demo'} />
      {state.source === 'demo' && (
        <p className="mt-4 text-caption text-text-muted">
          Профиль работает в demo-режиме и хранится локально в этом браузере.
        </p>
      )}
      {state.errorMessage && <p className="mt-4 text-caption text-status-danger">{state.errorMessage}</p>}
    </section>
  );
}
