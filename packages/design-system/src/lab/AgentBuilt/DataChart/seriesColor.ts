// The DS chart palette's order (`Chart/lib/chartPalette`), as text colors: a mark draws with
// `currentColor`, so one class colors a line, a bar, a legend dot and a tooltip dot alike.
const SERIES_COLORS = [
  'text-blue-500',
  'text-w-orange-500',
  'text-green-500',
  'text-purple-500',
  'text-amber-500',
  'text-teal-500',
] as const;

/** The color class of the series at `index`, cycling through the palette. */
export const seriesColor = (index: number) => SERIES_COLORS[index % SERIES_COLORS.length];
