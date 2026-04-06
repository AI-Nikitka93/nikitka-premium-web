import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';

import type { CatalogProduct } from '../../../data/catalog';
import { getProductHref } from '../../../data/catalog';
import { addToCart } from '../../../store/cartStore';
import {
  $concierge,
  closeConcierge,
  consumePromptSeed,
  type ConciergeProductContext,
} from '../../../store/conciergeStore';

interface ConciergeSidePanelProps {
  products: CatalogProduct[];
}

interface ConciergeTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ConciergeResponse {
  ok: boolean;
  answer?: string;
  recommendedProductIds?: number[];
  model?: string;
  source?: 'openrouter' | 'grounded-fallback';
  error?: string;
}

function SparklesIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.75 13.73 7l4.27 1.73L13.73 10.5 12 14.75l-1.73-4.25L6 8.73 10.27 7 12 2.75Z" />
      <path d="m18.5 13.5.92 2.08 2.08.92-2.08.92-.92 2.08-.92-2.08-2.08-.92 2.08-.92.92-2.08Z" />
      <path d="m5.5 14.5.7 1.55 1.55.7-1.55.7-.7 1.55-.7-1.55-1.55-.7 1.55-.7.7-1.55Z" />
    </svg>
  );
}

function buildIntroMessage(contextProduct: ConciergeProductContext | null): ConciergeTurn {
  if (contextProduct) {
    return {
      role: 'assistant',
      text: `Смотрю на ${contextProduct.title}. Могу помочь с размером, стилем, альтернативой внутри этой категории или подсказать, стоит ли брать именно этот товар.`,
    };
  }

  return {
    role: 'assistant',
    text: 'Опишите задачу: подарок, размер, обувь, худи или конкретный Belarus Heritage мотив. Я отвечу по актуальному каталогу и сразу покажу релевантные товары.',
  };
}

function Bubble({ turn }: { turn: ConciergeTurn }) {
  const isUser = turn.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[22rem] rounded-2xl border px-4 py-3 text-ui shadow-soft ${
          isUser
            ? 'border-border-accent bg-surface-2 text-text-primary'
            : 'border-border-ai bg-[rgba(111,143,131,0.1)] text-text-secondary'
        }`}
      >
        <p className="whitespace-pre-line">{turn.text}</p>
      </div>
    </div>
  );
}

export default function ConciergeSidePanel({ products }: ConciergeSidePanelProps) {
  const concierge = useStore($concierge);
  const [prompt, setPrompt] = useState('');
  const [history, setHistory] = useState<ConciergeTurn[]>([buildIntroMessage(null)]);
  const [recommendedIds, setRecommendedIds] = useState<number[]>(products.slice(0, 4).map((product) => product.id));
  const [responseModel, setResponseModel] = useState('grounded-fallback');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const recommendedProducts = useMemo(
    () =>
      recommendedIds
        .map((id) => products.find((product) => product.id === id))
        .filter((product): product is CatalogProduct => Boolean(product)),
    [products, recommendedIds],
  );

  useEffect(() => {
    setHistory([buildIntroMessage(concierge.contextProduct)]);
    setRecommendedIds(
      concierge.contextProduct
        ? [concierge.contextProduct.id, ...products.filter((product) => product.categorySlug === concierge.contextProduct?.categorySlug && product.id !== concierge.contextProduct.id).slice(0, 3).map((product) => product.id)]
        : products.slice(0, 4).map((product) => product.id),
    );
    setErrorMessage('');
    setResponseModel('grounded-fallback');
  }, [concierge.contextProduct, products]);

  useEffect(() => {
    if (!concierge.isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const seed = consumePromptSeed();

    if (seed) {
      setPrompt(seed);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeConcierge();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [concierge.isOpen]);

  async function sendPrompt(rawPrompt: string) {
    const message = rawPrompt.trim();

    if (!message || isLoading) {
      return;
    }

    const nextHistory = [...history, { role: 'user' as const, text: message }];

    setPrompt('');
    setIsLoading(true);
    setErrorMessage('');
    setHistory(nextHistory);

    try {
      const response = await fetch('/api/concierge/ask', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          message,
          history: nextHistory.slice(-6),
          currentProductId: concierge.contextProduct?.id ?? null,
        }),
      });
      const data = (await response.json()) as ConciergeResponse;
      if (!response.ok || !data.ok || !data.answer) {
        throw new Error(data.error || 'Concierge request failed.');
      }

      setHistory([...nextHistory, { role: 'assistant', text: data.answer }]);
      setRecommendedIds(data.recommendedProductIds ?? []);
      setResponseModel(data.model ?? 'grounded-fallback');
    } catch (error) {
      console.error('Concierge request failed.', error);
      setHistory([
        ...nextHistory,
        {
          role: 'assistant',
          text: 'Сейчас помощник временно недоступен. Продолжайте выбор на странице товара или попробуйте другой запрос.',
        },
      ]);
      setErrorMessage(error instanceof Error ? error.message : 'Unknown concierge error.');
      setResponseModel('grounded-fallback');
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault();
    void sendPrompt(prompt);
  }

  return (
    <div
      aria-hidden={!concierge.isOpen}
      className={`pointer-events-none fixed inset-0 z-modal ${concierge.isOpen ? 'opacity-100' : 'opacity-0'} transition duration-slow ease-signature`}
    >
      <button
        type="button"
        className={`absolute inset-0 bg-overlay-2 transition duration-slow ease-signature ${concierge.isOpen ? 'pointer-events-auto opacity-100' : 'opacity-0'}`}
        onClick={closeConcierge}
        aria-label="Закрыть AI Concierge"
      />

      <aside
        aria-label="AI Concierge"
        className={`pointer-events-auto absolute right-0 top-0 flex h-full w-full max-w-[32rem] flex-col border-l border-border-ai bg-[rgba(12,18,16,0.96)] shadow-deep backdrop-blur-xl transition duration-slow ease-signature ${
          concierge.isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="border-b border-border-soft px-5 py-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-pill border border-border-ai bg-[rgba(111,143,131,0.12)] text-brand-ai">
                  <SparklesIcon />
                </span>
                <div>
                  <p className="text-caption uppercase tracking-[0.22em] text-brand-ai">AI Concierge</p>
                  <h2 className="mt-1 font-display text-h2 font-semibold text-text-primary">Помощь в выборе</h2>
                </div>
              </div>
              <p className="mt-3 text-ui text-text-secondary">
                {concierge.contextProduct
                  ? `Контекст: ${concierge.contextProduct.title}`
                  : 'Помогу подобрать подарок, размер или подходящую вещь из коллекции.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeConcierge}
              className="focus-ring inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill border border-border-strong bg-surface-1 text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-2"
              aria-label="Закрыть AI Concierge"
            >
              <span aria-hidden="true" className="text-lg leading-none">×</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {concierge.contextProduct && (
            <div className="mb-5 rounded-2xl border border-border-soft bg-surface-1 p-4 shadow-soft">
              <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Вы сейчас смотрите</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-text-primary">{concierge.contextProduct.title}</p>
                  <p className="mt-1 text-caption text-text-secondary">{concierge.contextProduct.badge}</p>
                </div>
                <p className="font-display text-h3 text-text-primary">{concierge.contextProduct.priceStars} ★</p>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {history.map((turn, index) => (
              <Bubble key={`${turn.role}-${index}`} turn={turn} />
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-border-ai bg-[rgba(111,143,131,0.08)] px-4 py-3 text-ui text-text-secondary">
                  Смотрю каталог и подбираю ответ...
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              {(concierge.contextProduct
                ? ['Помоги с размером', 'Есть ли альтернатива', 'С чем сочетать']
                : ['Подобрать подарок до 300 ★', 'Нужна обувь', 'Помоги выбрать худи']
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendPrompt(chip)}
                  className="focus-ring inline-flex h-9 items-center rounded-pill border border-border-ai bg-[rgba(111,143,131,0.08)] px-3 text-caption text-text-primary transition duration-base ease-standard hover:border-brand-ai hover:bg-[rgba(111,143,131,0.14)]"
                >
                  {chip}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-border-soft bg-surface-1 p-4 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Рекомендации</p>
                <span className="text-caption text-text-muted">
                  {responseModel === 'grounded-fallback' ? 'Подбор по каталогу' : 'Подбор AI'}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {recommendedProducts.map((product) => (
                  <article key={product.id} className="rounded-xl border border-border-soft bg-surface-2 p-3">
                    <div className="flex gap-3">
                      <a href={getProductHref(product)} className="shrink-0" onClick={closeConcierge}>
                        <img src={product.image} alt={product.title} className="h-20 w-16 rounded-lg object-cover object-center" loading="lazy" />
                      </a>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">{product.badge}</p>
                            <a href={getProductHref(product)} className="mt-1 block font-medium text-text-primary" onClick={closeConcierge}>
                              {product.title}
                            </a>
                          </div>
                          <p className="font-display text-h3 text-text-primary">{product.priceStars} ★</p>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              addToCart({
                                id: product.id,
                                categorySlug: product.categorySlug,
                                title: product.title,
                                priceStars: product.priceStars,
                                image: product.image,
                                badge: product.badge,
                                sku: product.sku,
                              })}
                            className="focus-ring inline-flex h-9 items-center justify-center rounded-pill border border-transparent bg-brand px-3 text-caption font-medium text-text-primary shadow-accent transition duration-base ease-signature hover:-translate-y-px hover:bg-brand-hover"
                          >
                            В корзину
                          </button>
                          <a
                            href={getProductHref(product)}
                            onClick={closeConcierge}
                            className="focus-ring inline-flex h-9 items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-3 text-caption text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
                          >
                            Открыть товар
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className="border-t border-border-soft px-5 py-5 sm:px-6">
          <form className="space-y-3" onSubmit={handleSubmit}>
            <label className="block">
              <span className="sr-only">Сообщение AI Concierge</span>
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={3}
                placeholder={
                  concierge.contextProduct
                    ? `Например: какой размер выбрать для ${concierge.contextProduct.title}?`
                    : 'Например: нужен подарок до 300 ★ или подбери обувь в стиле Минска'
                }
                className="focus-ring w-full rounded-2xl border border-border-soft bg-surface-1 px-4 py-3 text-ui text-text-primary placeholder:text-text-muted"
              />
            </label>
            {errorMessage && <p className="text-caption text-status-danger">{errorMessage}</p>}
            <button
              type="submit"
              disabled={isLoading || !prompt.trim()}
              className={`focus-ring inline-flex h-control-lg w-full items-center justify-center rounded-pill px-5 text-ui font-medium transition duration-base ease-signature ${
                isLoading || !prompt.trim()
                  ? 'cursor-not-allowed border border-border-strong bg-surface-2 text-text-muted'
                  : 'border border-border-ai bg-surface-ai text-text-primary shadow-ai hover:-translate-y-px hover:border-brand-ai hover:bg-surface-3'
              }`}
            >
              {isLoading ? 'Подбираю ответ...' : 'Спросить AI'}
            </button>
          </form>
        </footer>
      </aside>
    </div>
  );
}
