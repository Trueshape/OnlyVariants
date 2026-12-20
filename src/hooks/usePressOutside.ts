import { useEffect, type RefObject } from 'react';

/** Calls `onClose` when the mouse is both pressed and released outside `ref`. */
export function usePressOutside(ref: RefObject<HTMLElement | null>, onClose: () => void, active = true) {
  useEffect(() => {
    if (!active) return;
    let pressedOutside = false;
    const outside = (e: Event) => !!ref.current && !ref.current.contains(e.target as Node);
    const down = (e: Event) => {
      pressedOutside = outside(e);
    };
    const up = (e: Event) => {
      if (pressedOutside && outside(e)) onClose();
      pressedOutside = false;
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointerup', up, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointerup', up, true);
    };
  }, [ref, onClose, active]);
}
