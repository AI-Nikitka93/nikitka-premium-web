import { atom } from 'nanostores';

export interface ConciergeProductContext {
  id: number;
  slug: string;
  title: string;
  categorySlug: string;
  priceStars: number;
  badge: string;
}

interface ConciergeState {
  isOpen: boolean;
  promptSeed: string;
  contextProduct: ConciergeProductContext | null;
}

const initialState: ConciergeState = {
  isOpen: false,
  promptSeed: '',
  contextProduct: null,
};

export const $concierge = atom<ConciergeState>(initialState);

export function openConcierge(payload?: {
  promptSeed?: string;
  contextProduct?: ConciergeProductContext | null;
}): void {
  const current = $concierge.get();

  $concierge.set({
    isOpen: true,
    promptSeed: payload?.promptSeed ?? current.promptSeed,
    contextProduct: payload?.contextProduct ?? current.contextProduct,
  });
}

export function closeConcierge(): void {
  const current = $concierge.get();

  $concierge.set({
    ...current,
    isOpen: false,
  });
}

export function setConciergeContextProduct(contextProduct: ConciergeProductContext | null): void {
  const current = $concierge.get();

  $concierge.set({
    ...current,
    contextProduct,
  });
}

export function clearConciergeContext(): void {
  const current = $concierge.get();

  $concierge.set({
    ...current,
    contextProduct: null,
    promptSeed: '',
  });
}

export function consumePromptSeed(): string {
  const current = $concierge.get();

  if (!current.promptSeed) {
    return '';
  }

  $concierge.set({
    ...current,
    promptSeed: '',
  });

  return current.promptSeed;
}
