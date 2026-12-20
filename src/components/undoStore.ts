// The last removal that can still be undone. Kept outside React so the card
// that asked for it can unmount (it leaves the list it was removed from).
export interface Undo {
  message: string;
  run: () => void;
}

let current: Undo | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function offerUndo(undo: Undo | null): void {
  current = undo;
  clearTimeout(timer);
  if (undo) timer = setTimeout(() => offerUndo(null), 6000);
  listeners.forEach((l) => l());
}

export const getUndo = () => current;

export function subscribeUndo(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
