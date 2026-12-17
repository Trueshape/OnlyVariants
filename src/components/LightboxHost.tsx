import { useSyncExternalStore } from 'react';
import type { Variant } from '../types/variant';
import CardLightbox from './CardLightbox';

// The lightbox state lives outside VariantsList on purpose: keeping it there
// re-rendered every card in the grid each time the lightbox opened or closed.
// It holds its own snapshot of the list it was opened from, so changing
// filters behind it can't shift its index onto a stale card.
interface LightboxState {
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

const close = () => setState(null);
const navigate = (index: number) => {
  if (state) setState({ ...state, index });
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getState = () => state;

export default function LightboxHost() {
  const lightbox = useSyncExternalStore(subscribe, getState);
  if (!lightbox) return null;
  return (
    <CardLightbox
      variants={lightbox.variants}
      index={lightbox.index}
      onNavigate={navigate}
      onClose={close}
    />
  );
}
