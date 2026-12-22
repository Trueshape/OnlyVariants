// #rgb / #rrggbb -> rgba(...) string at the given opacity (0-1). Malformed
// input falls back to opaque black rather than throwing.
export function hexToRgba(hex: string, opacity: number): string {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean;
  const value = parseInt(expanded, 16);
  if (expanded.length !== 6 || Number.isNaN(value)) return `rgba(0, 0, 0, ${opacity})`;
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

const CARD = [28, 31, 38]; // #1c1f26, the lightest surface badges sit on
const readable = new Map<string, string>();

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// The same color, lightened only as much as it takes to be readable (4.5:1) as
// text on a card tinted with that color at `bgAlpha`.
export function readableColor(hex: string, bgAlpha = 0): string {
  const key = `${hex}|${bgAlpha}`;
  const known = readable.get(key);
  if (known) return known;
  let result = hex;
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const background = luminance(base.map((v, i) => v * bgAlpha + CARD[i] * (1 - bgAlpha)));
    let text = base;
    for (let white = 0.05; white <= 1 && (luminance(text) + 0.05) / (background + 0.05) < 4.5; white += 0.05) {
      text = base.map((v) => Math.round(v + (255 - v) * white));
      result = `#${text.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    }
  }
  readable.set(key, result);
  return result;
}

// A badge/chip's background+border+text, all derived from one base color -
// picking one color re-themes the whole pill consistently. bgAlpha/
// borderAlpha default to the ratio the card's badges have always used.
export function badgeStyle(color: string, bgAlpha = 0.18, borderAlpha = 0.4) {
  return {
    background: hexToRgba(color, bgAlpha),
    borderColor: hexToRgba(color, borderAlpha),
    color: readableColor(color, bgAlpha),
  };
}
