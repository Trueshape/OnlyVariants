import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties } from 'react';

interface ArtistMoreProps {
  names: string[];
  style?: CSSProperties;
}

// "+2" chip; hovering it lists every artist in a popup styled like the menus
// (the card clips its own overflow, so the popup is drawn on the page).
export default function ArtistMore({ names, style }: ArtistMoreProps) {
  const [at, setAt] = useState<{ x: number; y: number; below: boolean } | null>(null);

  const show = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setAt({ x: r.left + r.width / 2, y: r.top < 120 ? r.bottom : r.top, below: r.top < 120 });
  };

  return (
    <>
      <span
        className="info-value info-value-more"
        style={style}
        tabIndex={0}
        onFocus={(e) => show(e.currentTarget)}
        onBlur={() => setAt(null)}
        onMouseEnter={(e) => show(e.currentTarget)}
        onMouseLeave={() => setAt(null)}
      >
        +{names.length - 1}
      </span>
      {at &&
        createPortal(
          <div
            className="artist-tip"
            role="tooltip"
            style={{
              left: at.x,
              top: at.y,
              transform: at.below ? 'translate(-50%, 0.4rem)' : 'translate(-50%, calc(-100% - 0.4rem))',
            }}
          >
            {names.map((n) => (
              <div key={n}>{n}</div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
