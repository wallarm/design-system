// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: formatted by Biome; the fitting itself moved to `behaviors/overflowFit.ts`, so any row can
// use it. Chips that collapse to "+N more" when they don't fit on the chips' first line, once a
// chips-overflow part is rendered.
import { bindOverflowFit, itemsThatFit } from '../../behaviors/lists/overflowFit';

// How many chips fit on one line of `available` pixels, in order, leaving
// room for the input and, when some don't fit, for the overflow part.
function chipsThatFit(input: {
  available: number;
  gap: number;
  widths: (number | undefined)[];
  overflow: number;
  reserve: number;
}) {
  return itemsThatFit(input).length;
}

// Watches the chips around a combobox's input and reports how many fit, or
// null when all of them do. `chips` are in value order.
function bindChipsOverflow(
  container: HTMLElement,
  {
    chips,
    overflow,
    input,
    report,
    subscribe,
  }: {
    chips: () => HTMLElement[];
    overflow: HTMLElement;
    input: () => HTMLElement | undefined;
    report: (visible: number | null) => void;
    subscribe: (listener: () => void) => () => void;
  },
) {
  return bindOverflowFit(container, {
    items: chips,
    overflow: () => overflow,
    reserve: () => {
      const field = input();
      return field ? parseFloat(getComputedStyle(field).minWidth) || 0 : 0;
    },
    report: visible => report(visible && visible.length),
    subscribe,
  });
}

export { bindChipsOverflow, chipsThatFit };
