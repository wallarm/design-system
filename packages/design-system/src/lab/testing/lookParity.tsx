import type { ReactElement } from 'react';
import { render } from '@testing-library/react';

/** Attributes DS CSS selects on; everything else (ids, data-part, data-scope) is Ark/Zag markup and ignored. */
const LOOK_ATTRS = [
  'data-state',
  'data-disabled',
  'data-orientation',
  'data-selected',
  'data-highlighted',
  'aria-selected',
  'aria-checked',
  'aria-pressed',
  'aria-expanded',
  'aria-disabled',
];

const describeLook = (el: Element): string[] => [
  `class="${[...el.classList].sort().join(' ')}"`,
  ...LOOK_ATTRS.flatMap(name =>
    el.hasAttribute(name) ? [`${name}="${el.getAttribute(name)}"`] : [],
  ),
];

// Keyed by slot; a repeated slot is keyed by its data-testid, or by its position when it has none.
const collect = (tree: ReactElement, ignore: string[]): Map<string, string[]> => {
  const { container, unmount } = render(tree);
  const elements = [...container.querySelectorAll('[data-slot]')].filter(
    el => !ignore.includes(el.getAttribute('data-slot') ?? ''),
  );
  const counts = new Map<string, number>();
  for (const el of elements) {
    const slot = el.getAttribute('data-slot') ?? '';
    counts.set(slot, (counts.get(slot) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  const looks = new Map<string, string[]>();
  for (const el of elements) {
    const slot = el.getAttribute('data-slot') ?? '';
    const index = seen.get(slot) ?? 0;
    seen.set(slot, index + 1);
    const key =
      (counts.get(slot) ?? 0) > 1
        ? `${slot}[${el.getAttribute('data-testid') ?? `#${index}`}]`
        : slot;
    looks.set(key, describeLook(el));
  }
  unmount();
  return looks;
};

/**
 * Renders both trees and compares every `data-slot` element: sorted class tokens and the
 * attributes in LOOK_ATTRS. Returns '' when they match, else one line per difference.
 */
export const lookParity = (
  lab: ReactElement,
  ark: ReactElement,
  opts: { ignoreSlots?: string[] } = {},
): string => {
  const ignore = opts.ignoreSlots ?? [];
  const labLooks = collect(lab, ignore);
  const arkLooks = collect(ark, ignore);
  const lines: string[] = [];
  for (const [key, labLook] of labLooks) {
    const arkLook = arkLooks.get(key);
    if (!arkLook) lines.push(`${key}: missing in ark`);
    else if (labLook.join(' ') !== arkLook.join(' '))
      lines.push(`${key}:\n  lab: ${labLook.join(' ')}\n  ark: ${arkLook.join(' ')}`);
  }
  for (const key of arkLooks.keys()) if (!labLooks.has(key)) lines.push(`${key}: missing in lab`);
  return lines.join('\n');
};
