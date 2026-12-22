import { type ClassArray, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// The design-system token is a weight, distinct from the font-sans family.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { 'font-weight': [{ font: ['regular'] }] } },
});

export const cn = (...inputs: ClassArray): string => twMerge(clsx(inputs));
