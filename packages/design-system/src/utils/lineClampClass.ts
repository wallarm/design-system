// Full class names, so Tailwind finds them in the source. Values outside 1–6 get no class,
// as before: a dynamic `line-clamp-${n}` was only generated when the literal existed elsewhere.
const LINE_CLAMP_CLASS: Record<number, string> = {
  1: 'line-clamp-1',
  2: 'line-clamp-2',
  3: 'line-clamp-3',
  4: 'line-clamp-4',
  5: 'line-clamp-5',
  6: 'line-clamp-6',
};

export const lineClampClass = (lineClamp: number | undefined) =>
  lineClamp ? LINE_CLAMP_CLASS[lineClamp] : undefined;
