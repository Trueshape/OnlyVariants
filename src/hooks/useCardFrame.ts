import { useEffect, useState } from 'react';

const KEY = 'marvelSnapCardFrame';

/** Looks shared by every card: the optional panel and grey outline (both off
    by default), the size of the corner ribbon and of the status bar's text
    (1 = default) and the width of the bar (1 = whole card; only used without
    the panel) and how far down it sits (0 = top edge, 1 = whole art height). */
export interface CardFrame {
  background: boolean;
  border: boolean;
  ribbonSize: number;
  barWidth: number;
  barTextSize: number;
  barOffset: number;
}

export const RIBBON_SIZE_MIN = 0.7;
export const RIBBON_SIZE_MAX = 2;
export const BAR_WIDTH_MIN = 0.6;
// As wide as the frame drawn in the card art.
const BAR_WIDTH_DEFAULT = 0.75;
export const BAR_TEXT_MIN = 0.7;
export const BAR_TEXT_MAX = 1.6;
export const BAR_OFFSET_MAX = 0.2;

function load(): CardFrame {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<CardFrame> | null;
    const size = Number(stored?.ribbonSize) || 1;
    const barWidth = Number(stored?.barWidth) || BAR_WIDTH_DEFAULT;
    const barTextSize = Number(stored?.barTextSize) || 1;
    return {
      background: stored?.background === true,
      border: stored?.border === true,
      ribbonSize: Math.min(RIBBON_SIZE_MAX, Math.max(RIBBON_SIZE_MIN, size)),
      barWidth: Math.min(1, Math.max(BAR_WIDTH_MIN, barWidth)),
      barTextSize: Math.min(BAR_TEXT_MAX, Math.max(BAR_TEXT_MIN, barTextSize)),
      barOffset: Math.min(BAR_OFFSET_MAX, Math.max(0, Number(stored?.barOffset) || 0)),
    };
  } catch {
    return { background: false, border: false, ribbonSize: 1, barWidth: BAR_WIDTH_DEFAULT, barTextSize: 1, barOffset: 0 };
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
