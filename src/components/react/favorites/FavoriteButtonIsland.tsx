import { useEffect } from 'react';
import { useStore } from '@nanostores/react';

import {
  $favoriteIds,
  $isFavoritesHydrated,
  ensureFavoritesStoreHydrated,
  toggleFavorite,
} from '../../../store/favoritesStore';

interface FavoriteButtonIslandProps {
  productId: number;
  title: string;
}

function HeartIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`h-5 w-5 transition duration-fast ease-standard ${active ? 'fill-current' : 'fill-none'}`}
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M12 20.25c-4.97-3.13-8.25-6.08-8.25-10.06A4.69 4.69 0 0 1 8.44 5.5c1.52 0 2.98.72 3.91 1.92A4.88 4.88 0 0 1 16.26 5.5a4.69 4.69 0 0 1 4.69 4.69c0 3.98-3.28 6.93-8.25 10.06Z" />
    </svg>
  );
}

export default function FavoriteButtonIsland({ productId, title }: FavoriteButtonIslandProps) {
  useEffect(() => {
    ensureFavoritesStoreHydrated();
  }, []);

  const favoriteIds = useStore($favoriteIds);
  const isHydrated = useStore($isFavoritesHydrated);
  const active = isHydrated ? favoriteIds.includes(productId) : false;

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(productId)}
      className={`focus-ring inline-flex h-control-sm w-control-sm items-center justify-center rounded-pill border transition duration-base ease-standard ${
        active
          ? 'border-border-accent bg-brand text-text-primary shadow-accent hover:bg-brand-hover'
          : 'border-border-strong bg-overlay-1 text-text-primary hover:border-border-accent hover:bg-surface-2'
      }`}
      aria-label={active ? `Убрать из избранного: ${title}` : `Добавить в избранное: ${title}`}
      aria-pressed={active}
    >
      <HeartIcon active={active} />
    </button>
  );
}
