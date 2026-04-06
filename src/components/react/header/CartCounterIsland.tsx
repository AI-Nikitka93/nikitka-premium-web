import { useEffect } from 'react';
import { useStore } from '@nanostores/react';

import {
  $cartCount,
  $isCartHydrated,
  ensureCartStoreHydrated,
  toggleCartDrawer,
} from '../../../store/cartStore';

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2.75 4.75h2.3l2.2 10.05a1 1 0 0 0 .98.78h8.92a1 1 0 0 0 .98-.79l1.35-6.04H7.5" />
      <circle cx="10.25" cy="18.6" r="1.4" />
      <circle cx="17.25" cy="18.6" r="1.4" />
    </svg>
  );
}

export default function CartCounterIsland() {
  useEffect(() => {
    ensureCartStoreHydrated();
  }, []);

  const cartCount = useStore($cartCount);
  const isHydrated = useStore($isCartHydrated);
  const visibleCount = isHydrated ? cartCount : 0;

  return (
    <button
      type="button"
      onClick={toggleCartDrawer}
      className="focus-ring relative inline-flex h-control-md items-center justify-center rounded-pill border border-border-strong bg-surface-2 px-4 text-text-primary shadow-soft transition duration-base ease-standard hover:border-border-accent hover:bg-surface-3"
      aria-label={`Открыть корзину. Товаров: ${visibleCount}`}
    >
      <CartIcon />
      <span className="ml-3 text-ui font-medium">Cart</span>
      <span className="ml-3 inline-flex min-w-7 items-center justify-center rounded-pill bg-brand px-2 py-1 text-caption font-semibold text-text-primary">
        {visibleCount}
      </span>
    </button>
  );
}
