export interface Hsva {
  /** Hue, 0 to 360. */
  h: number;
  /** Saturation, 0 to 100. */
  s: number;
  /** Brightness (HSV value), 0 to 100. */
  v: number;
  /** Alpha, 0 to 1. */
  a: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`, the `#` optional; `null` for anything else. */
export function parseHex(text: string): Hsva | null {
  let hex = text.trim().replace(/^#/, '');
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) return null;
  if (hex.length <= 4) hex = [...hex].map(c => c + c).join('');
  const byte = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  const [r, g, b] = [byte(0), byte(2), byte(4)];
  const a = hex.length === 8 ? byte(6) / 255 : 1;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: h * 60, s: max ? (d / max) * 100 : 0, v: (max / 255) * 100, a };
}

export function toRgb({ h, s, v }: Hsva): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v / 100) * (1 - (s / 100) * clamp(Math.min(k, 4 - k), 0, 1)) * 255);
  };
  return [f(5), f(3), f(1)];
}

/** `#rrggbb`, or `#rrggbbaa` when the color isn't opaque; lowercase. */
export function toHex(color: Hsva): string {
  const alpha = Math.round(clamp(color.a, 0, 1) * 255);
  const bytes = alpha === 255 ? toRgb(color) : [...toRgb(color), alpha];
  return `#${bytes.map(n => n.toString(16).padStart(2, '0')).join('')}`;
}

export const clampColor = (c: Hsva): Hsva => ({
  h: clamp(c.h, 0, 360),
  s: clamp(c.s, 0, 100),
  v: clamp(c.v, 0, 100),
  a: clamp(c.a, 0, 1),
});
