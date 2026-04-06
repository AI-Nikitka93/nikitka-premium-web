import { useEffect } from 'react';
import { useStore } from '@nanostores/react';

import {
  $isCartHydrated,
  $cartItems,
  addToCart,
  ensureCartStoreHydrated,
  openCartDrawer,
  type StorefrontProduct,
} from '../../../store/cartStore';

interface AddToCartIslandProps {
  product: StorefrontProduct;
}

export default function AddToCartIsland({ product }: AddToCartIslandProps) {
  useEffect(() => {
    ensureCartStoreHydrated();
  }, []);

  const isHydrated = useStore($isCartHydrated);
  const cartItems = useStore($cartItems);
  const sizeLabel = product.sizeLabel?.trim() || null;
  const existingItem = isHydrated
    ? cartItems.find((item) =>
        item.id === product.id &&
        (sizeLabel ? (item.sizeLabel ?? 'ONE SIZE') === sizeLabel : true),
      )
    : undefined;
  const isInCart = Boolean(existingItem);

  function handleClick() {
    if (isInCart) {
      openCartDrawer();
      return;
    }

    addToCart(product);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`focus-ring inline-flex h-control-md flex-1 items-center justify-center rounded-pill border px-4 text-ui font-medium transition duration-base ease-signature ${
        isInCart
          ? 'border-border-ai bg-surface-ai text-text-primary shadow-ai hover:border-brand-ai hover:bg-surface-3'
          : 'border-transparent bg-brand text-text-primary shadow-accent hover:-translate-y-px hover:bg-brand-hover'
      }`}
      aria-label={isInCart ? `Открыть корзину: ${product.title}` : `Добавить в корзину: ${product.title}`}
    >
      {isInCart ? `В корзине${existingItem && existingItem.quantity > 1 ? ` · ${existingItem.quantity}` : ''}` : 'В корзину'}
    </button>
  );
}
