import { atom, computed } from 'nanostores';

const FAVORITES_STORAGE_KEY = 'nikitka-premium-favorites:v1';
const isBrowser = typeof window !== 'undefined';

interface FavoritesState {
  ids: number[];
  isHydrated: boolean;
}

const initialFavoritesState: FavoritesState = {
  ids: [],
  isHydrated: false,
};

export const $favorites = atom<FavoritesState>(initialFavoritesState);
export const $favoriteIds = computed($favorites, (favorites) => favorites.ids);
export const $favoritesCount = computed($favoriteIds, (ids) => ids.length);
export const $isFavoritesHydrated = computed($favorites, (favorites) => favorites.isHydrated);

function sanitizeFavoriteIds(ids: unknown): number[] {
  if (!Array.isArray(ids)) {
    return [];
  }

  return ids.filter((id): id is number => typeof id === 'number');
}

function readFavoriteIdsFromStorage(): number[] {
  if (!isBrowser) {
    return [];
  }

  try {
    const rawValue = window.localStorage.getItem(FAVORITES_STORAGE_KEY);

    if (!rawValue) {
      return [];
    }

    return sanitizeFavoriteIds(JSON.parse(rawValue));
  } catch (error) {
    console.error('Failed to read favorites storage.', error);
    return [];
  }
}

function writeFavoriteIdsToStorage(ids: number[]): void {
  if (!isBrowser) {
    return;
  }

  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
  } catch (error) {
    console.error('Failed to persist favorites storage.', error);
  }
}

let favoritesStoreInitialized = false;

function initializeFavoritesStore(): void {
  if (!isBrowser || favoritesStoreInitialized) {
    return;
  }

  favoritesStoreInitialized = true;

  const ids = readFavoriteIdsFromStorage();
  $favorites.set({
    ids,
    isHydrated: true,
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== FAVORITES_STORAGE_KEY) {
      return;
    }

    $favorites.set({
      ids: readFavoriteIdsFromStorage(),
      isHydrated: true,
    });
  });
}

export function ensureFavoritesStoreHydrated(): void {
  if (!isBrowser) {
    return;
  }

  initializeFavoritesStore();
}

export function isFavorite(productId: number): boolean {
  ensureFavoritesStoreHydrated();
  return $favorites.get().ids.includes(productId);
}

export function toggleFavorite(productId: number): void {
  ensureFavoritesStoreHydrated();
  const current = $favorites.get();
  const nextIds = current.ids.includes(productId)
    ? current.ids.filter((id) => id !== productId)
    : [...current.ids, productId];

  writeFavoriteIdsToStorage(nextIds);

  $favorites.set({
    ids: nextIds,
    isHydrated: true,
  });
}
