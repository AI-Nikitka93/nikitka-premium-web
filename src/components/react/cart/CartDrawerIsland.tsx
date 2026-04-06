import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';

import {
  type CartItem,
  $cartItems,
  $isCartHydrated,
  $cartTotal,
  $isCartDrawerOpen,
  clearCart,
  closeCartDrawer,
  ensureCartStoreHydrated,
  removeFromCart,
  restoreCartItem,
  updateCartItemQuantity,
} from '../../../store/cartStore';
import {
  getDemoAccount,
  getDemoPreferredContactValue,
  submitDemoCheckoutIntent,
} from '../../../lib/demoStorefront';

interface CheckoutIntentResponse {
  ok: boolean;
  intentId?: string;
  totalStars?: number;
  notified?: boolean;
  notificationReason?: 'sent' | 'missing_config' | 'failed';
  error?: string;
}

interface CartDrawerIslandProps {
  initialCustomerName?: string;
  initialCustomerContact?: string;
}

function formatStars(total: number) {
  return `${total} ★`;
}

export default function CartDrawerIsland({
  initialCustomerName = '',
  initialCustomerContact = '',
}: CartDrawerIslandProps) {
  useEffect(() => {
    ensureCartStoreHydrated();
  }, []);

  const cartItems = useStore($cartItems);
  const cartTotal = useStore($cartTotal);
  const isOpen = useStore($isCartDrawerOpen);
  const isHydrated = useStore($isCartHydrated);

  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerContact, setCustomerContact] = useState(initialCustomerContact);
  const [customerNote, setCustomerNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successIntentId, setSuccessIntentId] = useState('');
  const [notified, setNotified] = useState<boolean | null>(null);
  const [lastRemovedItem, setLastRemovedItem] = useState<CartItem | null>(null);
  const [showOptionalNote, setShowOptionalNote] = useState(false);

  useEffect(() => {
    const demoAccount = getDemoAccount();

    if (!demoAccount) {
      return;
    }

    if (!customerName.trim()) {
      setCustomerName(demoAccount.fullName);
    }

    if (!customerContact.trim()) {
      setCustomerContact(getDemoPreferredContactValue(demoAccount));
    }
  }, [customerContact, customerName]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeCartDrawer();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (cartItems.length > 0 && successIntentId) {
      setSuccessIntentId('');
      setNotified(null);
      setErrorMessage('');
    }
  }, [cartItems.length, successIntentId]);

  const totalItems = cartItems.reduce((count, item) => count + item.quantity, 0);
  const canSubmit = cartItems.length > 0 && customerName.trim().length >= 2 && customerContact.trim().length >= 3 && !isSubmitting;

  function handleClose() {
    closeCartDrawer();
  }

  function resetAfterSuccess() {
    setSuccessIntentId('');
    setNotified(null);
    setCustomerName(initialCustomerName);
    setCustomerContact(initialCustomerContact);
    setCustomerNote('');
    setErrorMessage('');
    closeCartDrawer();
  }

  function handleRemoveItem(item: CartItem) {
    setLastRemovedItem(item);
    removeFromCart(item.id, item.sizeLabel);
  }

  function handleUndoRemove() {
    if (!lastRemovedItem) {
      return;
    }

    restoreCartItem(lastRemovedItem);
    setLastRemovedItem(null);
  }

  async function handleCheckoutIntent(event: { preventDefault: () => void }) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/checkout-intent', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          customerName,
          customerContact,
          customerNote,
          items: cartItems.map((item) => ({
            id: item.id,
            title: item.title,
            quantity: item.quantity,
            priceStars: item.priceStars,
            sku: item.sku,
            sizeLabel: item.sizeLabel,
          })),
        }),
      });

      let data: CheckoutIntentResponse | null = null;

      if (response.ok && response.headers.get('content-type')?.includes('application/json')) {
        data = (await response.json()) as CheckoutIntentResponse;
      }

      if (!data?.ok || !data.intentId) {
        const demoResult = submitDemoCheckoutIntent({
          customerName,
          customerContact,
          customerNote,
          items: cartItems.map((item) => ({
            id: item.id,
            title: item.title,
            quantity: item.quantity,
            priceStars: item.priceStars,
            sku: item.sku,
            sizeLabel: item.sizeLabel,
          })),
        });

        data = {
          ok: true,
          intentId: demoResult.intentId,
          totalStars: demoResult.totalStars,
          notified: false,
          notificationReason: 'missing_config',
        };
      }

      const confirmedIntentId = data.intentId ?? '';

      clearCart();
      setSuccessIntentId(confirmedIntentId);
      setNotified(Boolean(data.notified));
      setCustomerName(initialCustomerName);
      setCustomerContact(initialCustomerContact);
      setCustomerNote('');
    } catch (error) {
      console.error('Checkout intent request failed, switching to demo checkout.', error);

      try {
        const demoResult = submitDemoCheckoutIntent({
          customerName,
          customerContact,
          customerNote,
          items: cartItems.map((item) => ({
            id: item.id,
            title: item.title,
            quantity: item.quantity,
            priceStars: item.priceStars,
            sku: item.sku,
            sizeLabel: item.sizeLabel,
          })),
        });

        clearCart();
        setSuccessIntentId(demoResult.intentId);
        setNotified(false);
        setCustomerName(initialCustomerName);
        setCustomerContact(initialCustomerContact);
        setCustomerNote('');
      } catch (demoError) {
        setErrorMessage(demoError instanceof Error ? demoError.message : 'Не удалось отправить заказ. Попробуйте еще раз.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      aria-hidden={!isOpen}
      className={`pointer-events-none fixed inset-0 z-modal ${isOpen ? 'opacity-100' : 'opacity-0'} transition duration-slow ease-signature`}
    >
      <button
        type="button"
        className={`absolute inset-0 bg-overlay-2 transition duration-slow ease-signature ${isOpen ? 'pointer-events-auto opacity-100' : 'opacity-0'}`}
        onClick={handleClose}
        aria-label="Закрыть корзину"
      />

      <aside
        aria-label="Корзина"
        className={`pointer-events-auto absolute right-0 top-0 flex h-full w-full max-w-[30rem] flex-col border-l border-border-soft bg-[rgba(9,17,14,0.96)] shadow-deep backdrop-blur-xl transition duration-slow ease-signature ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border-soft px-5 py-5 sm:px-6">
          <div>
            <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">NIKITKA PREMIUM</p>
            <h2 className="mt-2 font-display text-h2 font-semibold text-text-primary">
              {successIntentId ? 'Запрос отправлен' : 'Корзина'}
            </h2>
            <p className="mt-2 text-ui text-text-secondary">
              {successIntentId
                ? 'Менеджер уже может подтвердить детали заказа.'
                : `${totalItems} ${totalItems === 1 ? 'товар готов' : totalItems < 5 ? 'товара готовы' : 'товаров готовы'} к оформлению.`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="focus-ring inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill border border-border-strong bg-surface-1 text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-2"
            aria-label="Закрыть корзину"
          >
            <span aria-hidden="true" className="text-lg leading-none">×</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {successIntentId ? (
            <div className="space-y-4 rounded-2xl border border-border-ai bg-surface-ai p-5 shadow-ai">
              <p className="text-caption uppercase tracking-[0.22em] text-brand-ai">Заказ принят</p>
              <h3 className="font-display text-h2 font-semibold text-text-primary">Заказ отправлен</h3>
              <p className="text-ui text-text-secondary">
                Номер заявки <code className="rounded bg-surface-1 px-2 py-1 text-text-primary">{successIntentId}</code>.
              </p>
              <p className="text-ui text-text-secondary">
                {notified
                  ? 'Уведомление отправлено, менеджер свяжется по вашему контакту.'
                  : 'Заявка сохранена. Менеджер свяжется с вами по указанному контакту.'}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={resetAfterSuccess}
                  className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-transparent bg-brand px-5 text-ui font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
                >
                  Продолжить просмотр
                </button>
                <a
                  href={`/order?intentId=${encodeURIComponent(successIntentId)}`}
                  onClick={resetAfterSuccess}
                  className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                >
                  Отследить заказ
                </a>
                <a
                  href="/catalog"
                  onClick={resetAfterSuccess}
                  className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                >
                  Открыть каталог
                </a>
              </div>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="space-y-4 rounded-2xl border border-border-soft bg-surface-1 p-5 shadow-soft">
              {lastRemovedItem && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border-ai bg-surface-ai p-4 shadow-ai">
                  <div>
                    <p className="text-caption uppercase tracking-[0.18em] text-brand-ai">Товар удален</p>
                    <p className="mt-1 text-ui text-text-secondary">
                      {lastRemovedItem.title} убран из корзины.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUndoRemove}
                    className="focus-ring inline-flex h-10 items-center justify-center rounded-pill border border-border-ai bg-[rgba(111,143,131,0.08)] px-4 text-caption font-medium text-text-primary transition duration-base ease-standard hover:border-brand-ai hover:bg-[rgba(111,143,131,0.14)]"
                  >
                    Вернуть
                  </button>
                </div>
              )}
              <p className="text-caption uppercase tracking-[0.22em] text-brand-metal">Корзина</p>
              <h3 className="font-display text-h2 font-semibold text-text-primary">Пока пусто</h3>
              <p className="text-ui text-text-secondary">
                Добавьте товар из каталога или страницы товара. Корзина сохранится в текущей сессии и позволит быстро отправить заказ менеджеру.
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/catalog"
                  onClick={handleClose}
                  className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-transparent bg-brand px-5 text-ui font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
                >
                  Перейти в каталог
                </a>
                <button
                  type="button"
                  onClick={handleClose}
                  className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                >
                  Закрыть
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {lastRemovedItem && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border-ai bg-surface-ai p-4 shadow-ai">
                  <div>
                    <p className="text-caption uppercase tracking-[0.18em] text-brand-ai">Товар удален</p>
                    <p className="mt-1 text-ui text-text-secondary">
                      {lastRemovedItem.title} удален из корзины.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUndoRemove}
                    className="focus-ring inline-flex h-10 items-center justify-center rounded-pill border border-border-ai bg-[rgba(111,143,131,0.08)] px-4 text-caption font-medium text-text-primary transition duration-base ease-standard hover:border-brand-ai hover:bg-[rgba(111,143,131,0.14)]"
                  >
                    Вернуть
                  </button>
                </div>
              )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-border-soft bg-surface-1 p-4 shadow-soft">
                    <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Позиций</p>
                    <p className="mt-2 font-display text-h2 font-semibold text-text-primary">{totalItems}</p>
                  </div>
                  <div className="rounded-2xl border border-border-soft bg-surface-1 p-4 shadow-soft">
                    <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Сумма</p>
                    <p className="mt-2 font-display text-h2 font-semibold text-text-primary">{formatStars(cartTotal)}</p>
                  </div>
                </div>

              <div className="space-y-4">
                {cartItems.map((item) => (
                  <article key={`${item.id}-${item.sizeLabel ?? 'ONE SIZE'}`} className="rounded-lg border border-border-soft bg-surface-1 p-3 shadow-soft">
                    <div className="flex gap-4">
                      <img src={item.image} alt={item.title} className="h-24 w-20 rounded-sm object-cover object-center" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">{item.badge}</p>
                            <h3 className="mt-1 font-medium text-text-primary">{item.title}</h3>
                            <p className="mt-1 text-caption text-text-secondary">{item.sizeLabel ?? 'ONE SIZE'}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item)}
                            className="focus-ring inline-flex h-8 items-center rounded-pill border border-border-strong px-3 text-caption text-text-secondary transition duration-base ease-standard hover:border-border-accent hover:text-text-primary"
                          >
                            Убрать
                          </button>
                        </div>

                        <div className="mt-4 flex items-end justify-between gap-4">
                          <div>
                            <p className="font-display text-h3 text-text-primary">{formatStars(item.priceStars)}</p>
                            <p className="mt-1 text-caption text-text-muted">{item.sku}</p>
                            <p className="mt-2 text-caption text-text-secondary">
                              {item.quantity} × {formatStars(item.priceStars)} = {formatStars(item.priceStars * item.quantity)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 rounded-pill border border-border-soft bg-surface-2 p-1">
                            <button
                              type="button"
                              onClick={() =>
                                item.quantity === 1
                                  ? handleRemoveItem(item)
                                  : updateCartItemQuantity(item.id, item.quantity - 1, item.sizeLabel)}
                              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-pill text-text-primary transition duration-fast ease-standard hover:bg-surface-3"
                              aria-label={item.quantity === 1 ? `Удалить ${item.title}` : `Уменьшить количество ${item.title}`}
                            >
                              −
                            </button>
                            <span className="min-w-8 text-center text-ui text-text-primary">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartItemQuantity(item.id, item.quantity + 1, item.sizeLabel)}
                              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-pill text-text-primary transition duration-fast ease-standard hover:bg-surface-3"
                              aria-label={`Увеличить количество ${item.title}`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <form className="space-y-4 rounded-2xl border border-border-ai bg-surface-ai p-4 shadow-ai" onSubmit={handleCheckoutIntent}>
                <div>
                  <p className="text-caption uppercase tracking-[0.22em] text-brand-ai">Checkout</p>
                  <p className="mt-2 text-ui text-text-secondary">
                    Оставьте только имя и удобный контакт. Этого достаточно, чтобы менеджер подтвердил заказ и уточнил детали.
                  </p>
                </div>

                <label className="block">
                  <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Имя</span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Например, Никита"
                    className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-surface-1 px-4 text-ui text-text-primary placeholder:text-text-muted"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-caption uppercase tracking-[0.18em] text-text-muted">Контакт</span>
                  <input
                    type="text"
                    value={customerContact}
                    onChange={(event) => setCustomerContact(event.target.value)}
                    placeholder="@telegram, email или телефон"
                    className="focus-ring h-control-lg w-full rounded-2xl border border-border-soft bg-surface-1 px-4 text-ui text-text-primary placeholder:text-text-muted"
                  />
                </label>

                <div className="rounded-2xl border border-border-soft bg-surface-1 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Комментарий</p>
                      <p className="mt-1 text-caption text-text-secondary">Необязательно. Добавьте размер, подарок или удобный способ связи.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOptionalNote((value) => !value)}
                      className="focus-ring inline-flex h-9 items-center rounded-pill border border-border-strong bg-surface-2 px-3 text-caption text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                    >
                      {showOptionalNote ? 'Скрыть' : 'Добавить'}
                    </button>
                  </div>

                  {showOptionalNote && (
                    <label className="mt-4 block">
                      <span className="sr-only">Комментарий к заказу</span>
                      <textarea
                        value={customerNote}
                        onChange={(event) => setCustomerNote(event.target.value)}
                        rows={3}
                        placeholder="Например, нужен подарок, размер L, удобнее ответить в Telegram"
                        className="focus-ring w-full rounded-2xl border border-border-soft bg-canvas px-4 py-3 text-ui text-text-primary placeholder:text-text-muted"
                      />
                    </label>
                  )}
                </div>

                {errorMessage && <p className="text-caption text-status-danger">{errorMessage}</p>}

                <div className="flex items-center justify-between gap-4 border-t border-border-soft pt-4">
                  <div>
                    <p className="text-caption uppercase tracking-[0.18em] text-text-muted">К оплате после подтверждения</p>
                    <p className="mt-1 font-display text-h2 font-semibold text-text-primary">{formatStars(cartTotal)}</p>
                  </div>
                  <button
                    type="submit"
                    disabled={!isHydrated || !canSubmit}
                    className={`focus-ring inline-flex h-control-lg items-center justify-center rounded-pill px-5 text-ui font-medium transition duration-base ease-signature ${
                      isHydrated && canSubmit
                        ? 'border border-transparent bg-brand text-text-primary shadow-accent hover:-translate-y-px hover:bg-brand-hover'
                        : 'cursor-not-allowed border border-border-strong bg-surface-2 text-text-muted'
                    }`}
                  >
                    {isSubmitting ? 'Отправляю заказ...' : 'Отправить заказ'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
