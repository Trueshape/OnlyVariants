import { useEffect, useState } from 'react';

const KEY = 'marvelSnapCardFrame';

/** Looks shared by every card: the optional panel and grey outline, the size of the corner ribbon and of the status bar's text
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
export const BAR_TEXT_MIN = 0.7;
export const BAR_TEXT_MAX = 1.6;
export const BAR_OFFSET_MAX = 0.2;

const DEFAULT_FRAME: CardFrame = {
  background: true,
  border: true,
  ribbonSize: 1.5,
  barWidth: 1,
  barTextSize: 1.5,
  barOffset: 0,
};

function load(): CardFrame {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<CardFrame> | null;
    const size = Number(stored?.ribbonSize) || DEFAULT_FRAME.ribbonSize;
    const barWidth = Number(stored?.barWidth) || DEFAULT_FRAME.barWidth;
    const barTextSize = Number(stored?.barTextSize) || DEFAULT_FRAME.barTextSize;
    return {
      background: stored?.background ?? DEFAULT_FRAME.background,
      border: stored?.border ?? DEFAULT_FRAME.border,
      ribbonSize: Math.min(RIBBON_SIZE_MAX, Math.max(RIBBON_SIZE_MIN, size)),
      barWidth: Math.min(1, Math.max(BAR_WIDTH_MIN, barWidth)),
      barTextSize: Math.min(BAR_TEXT_MAX, Math.max(BAR_TEXT_MIN, barTextSize)),
      barOffset: Math.min(BAR_OFFSET_MAX, Math.max(0, Number(stored?.barOffset) || 0)),
    };
  } catch {
    return DEFAULT_FRAME;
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
