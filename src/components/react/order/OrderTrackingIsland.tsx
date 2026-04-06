import { useEffect, useState } from 'react';

import {
  buildDemoOrderTimeline,
  describeDemoOrderStatus,
  type DemoAccountOrder,
  getDemoOrderByIntentId,
} from '../../../lib/demoStorefront';

interface OrderApiResponse {
  ok: boolean;
  order?: DemoAccountOrder;
  error?: string;
}

function isJsonResponse(response: Response): boolean {
  return response.headers.get('content-type')?.includes('application/json') ?? false;
}

async function loadApiOrder(intentId: string): Promise<DemoAccountOrder | null> {
  try {
    const response = await fetch(`/api/order?intentId=${encodeURIComponent(intentId)}`);

    if (!response.ok || !isJsonResponse(response)) {
      return null;
    }

    const data = (await response.json()) as OrderApiResponse;
    return data.ok && data.order ? data.order : null;
  } catch (error) {
    console.error('Failed to load order tracking API.', error);
    return null;
  }
}

export default function OrderTrackingIsland() {
  const [isLoading, setIsLoading] = useState(true);
  const [order, setOrder] = useState<DemoAccountOrder | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      const searchParams = new URLSearchParams(window.location.search);
      const intentId = searchParams.get('intentId')?.trim() ?? '';

      if (!intentId) {
        if (!cancelled) {
          setOrder(null);
          setIsLoading(false);
        }
        return;
      }

      const apiOrder = await loadApiOrder(intentId);
      const nextOrder = apiOrder ?? getDemoOrderByIntentId(intentId);

      if (!cancelled) {
        setOrder(nextOrder);
        setIsLoading(false);
      }
    }

    void loadOrder();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <section className="mt-8 rounded-[28px] border border-border-soft bg-surface-1 p-8 text-ui text-text-secondary shadow-soft">
        Загружаю маршрут заказа...
      </section>
    );
  }

  if (!order) {
    return (
      <section className="mt-8 rounded-[28px] border border-border-soft bg-surface-1 p-8 shadow-soft">
        <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Нет доступа</p>
        <h2 className="mt-3 font-display text-h2 font-semibold text-text-primary">Не удалось открыть заказ</h2>
        <p className="mt-3 max-w-2xl text-ui text-text-secondary">
          Заказ с таким номером не найден в этом браузере. Если это demo-заказ, откройте ту же ссылку на том
          же устройстве, где оформляли покупку.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/account/orders"
            className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-transparent bg-brand px-6 font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
          >
            Открыть кабинет
          </a>
          <a
            href="/catalog"
            className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-6 font-medium text-text-primary shadow-soft transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
          >
            Вернуться в каталог
          </a>
        </div>
      </section>
    );
  }

  const statusMeta = describeDemoOrderStatus(order.statusCode);
  const timeline = buildDemoOrderTimeline(order.statusCode);
  const toneClassByStatus = {
    brand: 'border-border-ai bg-surface-ai text-text-accent',
    success: 'border-border-accent bg-surface-2 text-text-primary',
    danger: 'border-[rgba(191,87,83,0.36)] bg-[rgba(191,87,83,0.12)] text-status-danger',
  } as const;

  return (
    <>
      <section className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
        <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Текущий статус</p>
              <h2 className="mt-3 font-display text-h1 font-semibold text-text-primary">{statusMeta.label}</h2>
              <p className="mt-3 max-w-2xl text-ui text-text-secondary">{statusMeta.description}</p>
            </div>
            <div className={`inline-flex h-control-md items-center rounded-pill border px-4 text-caption uppercase tracking-[0.16em] ${toneClassByStatus[statusMeta.tone]}`}>
              Шаг {statusMeta.step} из {statusMeta.totalSteps}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {timeline.map((step, index) => (
              <article
                key={`${step.label}-${index}`}
                className={`rounded-2xl border p-4 ${
                  step.state === 'complete'
                    ? 'border-border-accent bg-surface-2'
                    : step.state === 'current'
                      ? 'border-border-ai bg-surface-ai'
                      : step.state === 'cancelled'
                        ? 'border-[rgba(191,87,83,0.24)] bg-[rgba(191,87,83,0.08)]'
                        : 'border-border-soft bg-canvas'
                }`}
              >
                <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Этап {index + 1}</p>
                <p className="mt-2 font-medium text-text-primary">{step.label}</p>
                <p className="mt-2 text-caption text-text-secondary">{step.description}</p>
              </article>
            ))}
          </div>
        </article>

        <aside className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
          <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Сводка</p>
          <dl className="mt-5 space-y-4 text-ui text-text-secondary">
            <div className="flex items-start justify-between gap-4 border-b border-border-soft pb-3">
              <dt>Номер</dt>
              <dd className="text-right font-medium text-text-primary">{order.intentId}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border-soft pb-3">
              <dt>Создан</dt>
              <dd className="text-right text-text-primary">{order.createdAt}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border-soft pb-3">
              <dt>Обновлен</dt>
              <dd className="text-right text-text-primary">{order.updatedAt}</dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-b border-border-soft pb-3">
              <dt>Контакт</dt>
              <dd className="text-right text-text-primary">{order.customerContact}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt>Сумма</dt>
              <dd className="text-right font-display text-h3 text-text-primary">{order.totalStars} ★</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
        <article className="rounded-[28px] border border-border-soft bg-surface-1 p-6 shadow-soft sm:p-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Состав заказа</p>
              <h2 className="mt-2 font-display text-h1 font-semibold text-text-primary">{order.items.length} позиций в заявке</h2>
            </div>
            <p className="text-ui text-text-secondary">{order.totalStars} ★</p>
          </div>

          <div className="mt-6 space-y-4">
            {order.items.map((item, index) => (
              <article key={`${item.id}-${index}`} className="rounded-2xl border border-border-soft bg-surface-2 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-text-primary">{item.title}</p>
                    <p className="mt-2 text-caption text-text-secondary">
                      SKU {item.sku || 'N/A'}
                      {item.sizeLabel ? ` · Размер ${item.sizeLabel}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-h3 text-text-primary">{item.priceStars * item.quantity} ★</p>
                    <p className="mt-1 text-caption text-text-secondary">
                      {item.quantity} × {item.priceStars} ★
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </article>

        <article className="rounded-[28px] border border-border-ai bg-surface-ai p-6 shadow-ai sm:p-8">
          <p className="text-caption uppercase tracking-[0.22em] text-brand-ai">Следующий шаг</p>
          <h2 className="mt-2 font-display text-h1 font-semibold text-text-primary">Что делать сейчас</h2>
          <p className="mt-3 text-ui text-text-secondary">
            На публичной версии это demo-order tracking. Маршрут заказа хранится локально в браузере и показывает,
            как выглядел бы реальный post-purchase flow.
          </p>
          {order.customerNote && (
            <div className="mt-6 rounded-2xl border border-border-soft bg-[rgba(9,17,14,0.32)] p-4">
              <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Ваш комментарий</p>
              <p className="mt-2 text-ui text-text-primary">{order.customerNote}</p>
            </div>
          )}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href="/catalog"
              className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-transparent bg-brand px-6 font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
            >
              Вернуться в каталог
            </a>
            <a
              href="https://t.me/botikovodlj_bot"
              target="_blank"
              rel="noreferrer"
              className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-6 font-medium text-text-primary shadow-soft transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
            >
              Открыть Telegram-бота
            </a>
          </div>
        </article>
      </section>
    </>
  );
}
