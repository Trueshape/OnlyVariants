import type { Variant } from '../types/variant';

// The lightbox state lives outside VariantsList on purpose: keeping it there
// re-rendered every card in the grid each time the lightbox opened or closed.
// It holds its own snapshot of the list it was opened from, so changing
// filters behind it can't shift its index onto a stale card.
export interface LightboxState {
  variants: Variant[];
  index: number;
}

let state: LightboxState | null = null;
const listeners = new Set<() => void>();

function setState(next: LightboxState | null) {
  state = next;
  listeners.forEach((l) => l());
}

export function openLightbox(variants: Variant[], index: number) {
  setState({ variants, index });
}

export const closeLightbox = () => setState(null);
export const navigateLightbox = (index: number) => {
  if (state) setState({ ...state, index });
};
export const subscribeLightbox = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getLightboxState = () => state;
