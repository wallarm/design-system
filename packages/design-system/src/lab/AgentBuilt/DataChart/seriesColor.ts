import { chartColorRecipe } from '../../../recipes';

// The DS chart palette's order (`Chart/lib/chartPalette`) as `chartColorRecipe` text colors.
const ORDER = ['blue', 'brand', 'green', 'purple', 'amber', 'teal'] as const;

/** The color class of the series at `index`, cycling through the palette. */
export const seriesColor = (index: number) =>
  chartColorRecipe({ color: ORDER[index % ORDER.length] });
