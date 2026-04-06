import { atom, computed } from 'nanostores';

export interface StorefrontProduct {
  id: number;
  categorySlug: string;
  title: string;
  priceStars: number;
  image: string;
  badge: string;
  sku: string;
  sizeLabel?: string;
}

export interface CartItem extends StorefrontProduct {
  quantity: number;
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  isHydrated: boolean;
}

const CART_STORAGE_KEY = 'nikitka-premium-cart:v1';
const isBrowser = typeof window !== 'undefined';

const initialCartState: CartState = {
  items: [],
  isDrawerOpen: false,
  isHydrated: false,
};

export const $cart = atom<CartState>(initialCartState);

export const $cartItems = computed($cart, (cart) => cart.items);
export const $cartCount = computed($cartItems, (items) =>
  items.reduce((total, item) => total + item.quantity, 0),
);
export const $cartTotal = computed($cartItems, (items) =>
  items.reduce((total, item) => total + item.priceStars * item.quantity, 0),
);
export const $isCartDrawerOpen = computed($cart, (cart) => cart.isDrawerOpen);
export const $isCartHydrated = computed($cart, (cart) => cart.isHydrated);

function sanitizeCartItem(item: Partial<CartItem> | null | undefined): CartItem | null {
  if (!item) {
    return null;
  }

  if (
    typeof item.id !== 'number' ||
    typeof item.categorySlug !== 'string' ||
    typeof item.title !== 'string' ||
    typeof item.priceStars !== 'number' ||
    typeof item.image !== 'string' ||
    typeof item.badge !== 'string' ||
    typeof item.sku !== 'string'
  ) {
    return null;
  }

  const quantity = typeof item.quantity === 'number' && item.quantity > 0 ? Math.floor(item.quantity) : 1;

  return {
    id: item.id,
    categorySlug: item.categorySlug,
    title: item.title,
    priceStars: item.priceStars,
    image: item.image,
    badge: item.badge,
    sku: item.sku,
    sizeLabel: typeof item.sizeLabel === 'string' && item.sizeLabel.trim() ? item.sizeLabel.trim() : 'ONE SIZE',
    quantity,
  };
}

function cartItemKey(item: Pick<CartItem, 'id' | 'sizeLabel'>): string {
  return `${item.id}:${item.sizeLabel ?? 'ONE SIZE'}`;
}

function readCartItemsFromStorage(): CartItem[] {
  if (!isBrowser) {
    return [];
  }

  try {
    const rawValue = window.localStorage.getItem(CART_STORAGE_KEY);

    if (!rawValue) {
      return [];
    }

    const parsed = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((item) => sanitizeCartItem(item))
      .filter((item): item is CartItem => item !== null);
  } catch (error) {
    console.error('Failed to read cart storage.', error);
    return [];
  }
}

function writeCartItemsToStorage(items: CartItem[]): void {
  if (!isBrowser) {
    return;
  }

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error('Failed to persist cart storage.', error);
  }
}

let cartStoreInitialized = false;

function initializeCartStore(): void {
  if (!isBrowser || cartStoreInitialized) {
    return;
  }

  cartStoreInitialized = true;

  const items = readCartItemsFromStorage();
  $cart.set({
    items,
    isDrawerOpen: false,
    isHydrated: true,
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== CART_STORAGE_KEY) {
      return;
    }

    const nextItems = readCartItemsFromStorage();
    $cart.set({
      items: nextItems,
      isDrawerOpen: false,
      isHydrated: true,
    });
  });
}

export function ensureCartStoreHydrated(): void {
  if (!isBrowser) {
    return;
  }

  initializeCartStore();
}

export function isProductInCart(productId: number): boolean {
  ensureCartStoreHydrated();
  return $cart.get().items.some((item) => item.id === productId);
}

export function openCartDrawer(): void {
  ensureCartStoreHydrated();
  const current = $cart.get();

  $cart.set({
    ...current,
    isHydrated: true,
    isDrawerOpen: true,
  });
}

export function closeCartDrawer(): void {
  ensureCartStoreHydrated();
  const current = $cart.get();

  $cart.set({
    ...current,
    isHydrated: true,
    isDrawerOpen: false,
  });
}

export function toggleCartDrawer(): void {
  ensureCartStoreHydrated();
  const current = $cart.get();

  $cart.set({
    ...current,
    isHydrated: true,
    isDrawerOpen: !current.isDrawerOpen,
  });
}

export function addToCart(product: StorefrontProduct): void {
  ensureCartStoreHydrated();
  const current = $cart.get();
  const safeProduct = {
    ...product,
    sizeLabel: product.sizeLabel?.trim() || 'ONE SIZE',
  };
  const targetKey = cartItemKey({
    id: safeProduct.id,
    sizeLabel: safeProduct.sizeLabel,
  });
  const existingItem = current.items.find((item) => cartItemKey(item) === targetKey);

  const nextItems = existingItem
    ? current.items.map((item) =>
        cartItemKey(item) === targetKey
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item,
      )
    : [...current.items, { ...safeProduct, quantity: 1 }];

  writeCartItemsToStorage(nextItems);

  $cart.set({
    items: nextItems,
    isDrawerOpen: true,
    isHydrated: true,
  });
}

export function restoreCartItem(item: CartItem): void {
  ensureCartStoreHydrated();
  const current = $cart.get();
  const targetKey = cartItemKey(item);
  const existingItem = current.items.find((candidate) => cartItemKey(candidate) === targetKey);
  const nextItems = existingItem
    ? current.items.map((candidate) =>
        cartItemKey(candidate) === targetKey
          ? {
              ...candidate,
              quantity: candidate.quantity + item.quantity,
            }
          : candidate,
      )
    : [...current.items, item];

  writeCartItemsToStorage(nextItems);

  $cart.set({
    items: nextItems,
    isDrawerOpen: true,
    isHydrated: true,
  });
}

export function removeFromCart(productId: number, sizeLabel?: string): void {
  ensureCartStoreHydrated();
  const current = $cart.get();
  const targetKey = cartItemKey({
    id: productId,
    sizeLabel: sizeLabel?.trim() || 'ONE SIZE',
  });
  const nextItems = current.items.filter((item) => cartItemKey(item) !== targetKey);

  writeCartItemsToStorage(nextItems);

  $cart.set({
    items: nextItems,
    isDrawerOpen: current.isDrawerOpen,
    isHydrated: true,
  });
}

export function updateCartItemQuantity(productId: number, quantity: number, sizeLabel?: string): void {
  ensureCartStoreHydrated();
  const safeQuantity = Math.floor(quantity);
  const current = $cart.get();
  const targetKey = cartItemKey({
    id: productId,
    sizeLabel: sizeLabel?.trim() || 'ONE SIZE',
  });

  if (safeQuantity <= 0) {
    const nextItems = current.items.filter((item) => cartItemKey(item) !== targetKey);

    writeCartItemsToStorage(nextItems);

    $cart.set({
      items: nextItems,
      isDrawerOpen: current.isDrawerOpen,
      isHydrated: true,
    });
    return;
  }

  const nextItems = current.items.map((item) =>
    cartItemKey(item) === targetKey
      ? {
          ...item,
          quantity: safeQuantity,
        }
      : item,
  );

  writeCartItemsToStorage(nextItems);

  $cart.set({
    items: nextItems,
    isDrawerOpen: current.isDrawerOpen,
    isHydrated: true,
  });
}

export function clearCart(): void {
  ensureCartStoreHydrated();
  const current = $cart.get();

  writeCartItemsToStorage([]);

  $cart.set({
    items: [],
    isDrawerOpen: current.isDrawerOpen,
    isHydrated: true,
  });
}
