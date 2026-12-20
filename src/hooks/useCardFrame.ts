import { useEffect, useState } from 'react';

const KEY = 'marvelSnapCardFrame';

/** Looks shared by every card: the optional panel and grey outline (both off
    by default) and the size of the corner ribbon (1 = default). */
export interface CardFrame {
  background: boolean;
  border: boolean;
  ribbonSize: number;
}

export const RIBBON_SIZE_MIN = 0.7;
export const RIBBON_SIZE_MAX = 2;

function load(): CardFrame {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<CardFrame> | null;
    const size = Number(stored?.ribbonSize) || 1;
    return {
      background: stored?.background === true,
      border: stored?.border === true,
      ribbonSize: Math.min(RIBBON_SIZE_MAX, Math.max(RIBBON_SIZE_MIN, size)),
    };
  } catch {
    return { background: false, border: false, ribbonSize: 1 };
  }
}

export function useCardFrame() {
  const [frame, setFrame] = useState<CardFrame>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(frame));
    } catch {
      // ignore storage write failures (quota / privacy mode)
    }
  }, [frame]);

  return [frame, setFrame] as const;
}
