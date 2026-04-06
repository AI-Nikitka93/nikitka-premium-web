import { useEffect, useMemo, useState } from 'react';
import { useStore } from '@nanostores/react';

import type { CatalogProduct } from '../../../data/catalog';
import { getDefaultProductSize, getProductSizeOptions } from '../../../data/catalog';
import {
  $cartItems,
  $isCartHydrated,
  addToCart,
  ensureCartStoreHydrated,
  openCartDrawer,
} from '../../../store/cartStore';
import { openConcierge } from '../../../store/conciergeStore';

interface ProductPurchasePanelIslandProps {
  product: CatalogProduct;
}

export default function ProductPurchasePanelIsland({ product }: ProductPurchasePanelIslandProps) {
  useEffect(() => {
    ensureCartStoreHydrated();
  }, []);

  const sizeOptions = useMemo(() => getProductSizeOptions(product.categorySlug), [product.categorySlug]);
  const [selectedSize, setSelectedSize] = useState(getDefaultProductSize(product.categorySlug));
  const isCartHydrated = useStore($isCartHydrated);
  const cartItems = useStore($cartItems);

  const cartEntry = isCartHydrated
    ? cartItems.find(
        (item) => item.id === product.id && (item.sizeLabel ?? 'ONE SIZE') === selectedSize,
      )
    : undefined;

  function handleAddToCart() {
    if (cartEntry) {
      openCartDrawer();
      return;
    }

    addToCart({
      id: product.id,
      categorySlug: product.categorySlug,
      title: product.title,
      priceStars: product.priceStars,
      image: product.image,
      badge: product.badge,
      sku: product.sku,
      sizeLabel: selectedSize,
    });
  }

  function handleOpenConcierge(promptSeed: string) {
    openConcierge({
      promptSeed,
      contextProduct: {
        id: product.id,
        slug: product.slug,
        title: product.title,
        categorySlug: product.categorySlug,
        priceStars: product.priceStars,
        badge: product.badge,
      },
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-caption uppercase tracking-[0.18em] text-text-muted">Размер</p>
          <button
            type="button"
            onClick={() => handleOpenConcierge(`Помоги выбрать размер для ${product.title}`)}
            className="focus-ring inline-flex h-9 items-center rounded-pill border border-border-ai bg-[rgba(111,143,131,0.08)] px-3 text-caption text-text-primary transition duration-base ease-standard hover:border-brand-ai hover:bg-[rgba(111,143,131,0.14)]"
          >
            Помощь с размером
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {sizeOptions.map((size) => {
            const active = size === selectedSize;

            return (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`focus-ring inline-flex h-control-md min-w-14 items-center justify-center rounded-pill border px-4 text-ui font-medium transition duration-base ease-standard ${
                  active
                    ? 'border-border-accent bg-surface-2 text-text-primary shadow-soft'
                    : 'border-border-soft bg-surface-1 text-text-secondary hover:border-border-accent hover:text-text-primary'
                }`}
                aria-pressed={active}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handleAddToCart}
          className={`focus-ring inline-flex h-control-lg flex-1 items-center justify-center rounded-pill border px-6 text-ui font-medium transition duration-base ease-signature ${
            cartEntry
              ? 'border-border-ai bg-surface-ai text-text-primary shadow-ai hover:border-brand-ai hover:bg-surface-3'
              : 'border-transparent bg-brand text-text-primary shadow-accent hover:-translate-y-px hover:bg-brand-hover'
          }`}
        >
          {cartEntry ? `В корзине · ${cartEntry.quantity}` : 'В корзину'}
        </button>
        <button
          type="button"
          onClick={() => handleOpenConcierge(`С чем сочетать ${product.title}?`)}
          className="focus-ring inline-flex h-control-lg items-center justify-center rounded-pill border border-border-strong bg-surface-1 px-5 text-ui font-medium text-text-primary transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
        >
          Помощь в выборе
        </button>
      </div>

      <div className="rounded-2xl border border-border-soft bg-surface-1 p-4 shadow-soft">
        <p className="text-caption uppercase tracking-[0.18em] text-brand-metal">Concierge Prompt</p>
        <p className="mt-2 text-ui text-text-secondary">
          Откройте AI для этого товара, если нужно проверить посадку, подобрать альтернативу внутри категории или понять,
          насколько этот силуэт подходит под ваш сценарий.
        </p>
      </div>
    </div>
  );
}
