import { useEffect, useState } from 'react';

const KEY = 'marvelSnapCardFrame';

/** The optional panel and grey outline of every card, both off by default. */
export interface CardFrame {
  background: boolean;
  border: boolean;
}

function load(): CardFrame {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<CardFrame> | null;
    return { background: stored?.background === true, border: stored?.border === true };
  } catch {
    return { background: false, border: false };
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
