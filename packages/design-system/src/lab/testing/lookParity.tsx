import type { ReactElement } from 'react';

import { rs } from '@rstest/core';
import { act, render } from '@testing-library/react';

import { cn } from '../../utils/cn';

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

// `labOnly`: attributes the lab adds on this slot that Ark lacks (`aria-checked` on a treeitem with
// a check box). Left out of the comparison; on the lab side (`require`) a missing one is a difference.
// `labClasses`: lab tokens standing in for an Ark inline style (a slider thumb's position); on the
// lab side each must be there (else `no class x`), and is then left out.
const describeLook = (
  el: Element,
  classAliases: Record<string, string>,
  labOnly: string[] = [],
  require = false,
  labClasses: string[] = [],
  skip: string[] = [],
  extra: string[] = [],
): string[] => [
  ...labClasses.flatMap(token => (el.classList.contains(token) ? [] : [`no class ${token}`])),
  `class="${[...el.classList]
    .filter(token => !labClasses.includes(token))
    // An empty alias drops the token: an Ark state the lab never sets (its look comes another way).
    .flatMap(token => {
      const alias = classAliases[token] ?? token;
      return alias === '' ? [] : [alias];
    })
    .sort()
    .join(' ')}"`,
  ...[...LOOK_ATTRS, ...extra].flatMap(name => {
    if (skip.includes(name)) return [];
    if (labOnly.includes(name)) return require && !el.hasAttribute(name) ? [`no ${name}`] : [];
    return el.hasAttribute(name) ? [`${name}="${el.getAttribute(name)}"`] : [];
  }),
];

// The slot an element pairs by: its data-slot, else an Ark part's scope and part named the way the
// kernel names slots (`root` → the scope, others `<scope>-<part>`), since Ark parts carry no data-slot.
const slotOf = (el: Element): string | null => {
  const slot = el.getAttribute('data-slot');
  if (slot !== null) return slot;
  const scope = el.getAttribute('data-scope');
  const part = el.getAttribute('data-part');
  if (scope === null || part === null) return null;
  return part === 'root' ? scope : `${scope}-${part}`;
};

// `[&_[data-part=list]]:w-full` on an Ark ancestor styles its `[data-part=list]` descendants. The
// lab may not key styles to data-part (spec §5.6 rule 8), so it puts `w-full` on the part itself:
// move such a class onto the parts it selects, merged after theirs (`cn`), since the descendant
// selector is more specific and wins over a same-group utility the part has.
const PART_CLASS = /^\[&_\[data-part=([\w-]+)\]\]:(.+)$/;
const resolvePartClasses = (container: Element) => {
  for (const el of container.querySelectorAll('[class*="[data-part="]')) {
    // A copy: the loop removes tokens from the live list.
    for (const token of Array.from(el.classList)) {
      const [, part, utility] = token.match(PART_CLASS) ?? [];
      if (!part || !utility) continue;
      el.classList.remove(token);
      for (const target of el.querySelectorAll(`[data-part="${part}"]`)) {
        target.setAttribute('class', cn(target.getAttribute('class'), utility));
      }
    }
  }
};

// The rest of an Ark class keyed to a part (`[&:has([data-part=description])]:grid`,
// `*:data-[part=description]:col-start-2`) is the same selector on the kernel's data-slot name,
// which is what the lab writes: read it so, in the scope of the element (or its nearest scoped
// ancestor), named as `slotOf` names parts.
const PART_SELECTOR = /\[data-part=([\w-]+)\]|data-\[part=([\w-]+)\]/g;
const translatePartSelectors = (container: Element) => {
  for (const el of container.querySelectorAll('[class*="part="]')) {
    const scope = el.closest('[data-scope]')?.getAttribute('data-scope');
    if (!scope) continue;
    const slot = (part: string) => (part === 'root' ? scope : `${scope}-${part}`);
    // A token naming its own `[data-scope=…]` selects another widget's parts (InputGroupAddon's
    // `[&>[data-scope=select]]:[&>[data-part=trigger]]:…`): the same class on both sides, kept.
    const classes = [...el.classList].map(token =>
      token.includes('data-scope=')
        ? token
        : token.replace(PART_SELECTOR, (_match, attr?: string, variant?: string) =>
            attr ? `[data-slot=${slot(attr)}]` : `data-[slot=${slot(variant ?? '')}]`,
          ),
    );
    el.setAttribute('class', classes.join(' '));
  }
};

// Per slot, a token list, or one read off each element (a scrollbar's depends on its orientation).
type LabClasses = Record<string, string | ((el: Element) => string)>;
const classesOf = (own: LabClasses[string] | undefined, el: Element) =>
  typeof own === 'function' ? own(el) : own;

interface Look {
  label: string;
  look: string[];
}

// Keyed by slot; a repeated slot by its position among that slot's elements, labelled with its
// data-testid (plus the position when the test id repeats too). A hidden element draws nothing,
// so it and what it contains are skipped, unless `hidden` is one of the extra attributes.
const collect = async (
  tree: ReactElement,
  ignore: string[],
  aliases: Record<string, string>,
  classAliases: Record<string, string> = {},
  labOnly: {
    attrs: Record<string, string[]>;
    require: boolean;
    skip?: Record<string, string[]>;
  } = { attrs: {}, require: false },
  labClasses: LabClasses = {},
  prepare?: () => Promise<void>,
  extra: string[] = [],
): Promise<Map<string, Look>> => {
  // The body, not the container: an open overlay portals its content there.
  const { baseElement: container, unmount } = render(tree);
  // A bare await would let an open overlay update outside act; prepare runs its own (userEvent).
  if (prepare) await prepare();
  resolvePartClasses(container);
  translatePartSelectors(container);
  const named = (el: Element) => {
    const slot = slotOf(el);
    return slot === null ? null : (aliases[slot] ?? slot);
  };
  const elements = [...container.querySelectorAll('*')].filter(el => {
    const slot = named(el);
    return (
      slot !== null &&
      !ignore.includes(slot) &&
      (extra.includes('hidden') || !el.closest('[hidden]'))
    );
  });
  const counts = new Map<string, number>();
  for (const el of elements) {
    const slot = named(el) ?? '';
    for (const key of [slot, `${slot}|${el.getAttribute('data-testid') ?? ''}`]) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const seen = new Map<string, number>();
  const looks = new Map<string, Look>();
  for (const el of elements) {
    const slot = named(el) ?? '';
    const testId = el.getAttribute('data-testid');
    const id = `${slot}|${testId ?? ''}`;
    const index = seen.get(slot) ?? 0;
    const same = seen.get(id) ?? 0;
    seen.set(slot, index + 1);
    seen.set(id, same + 1);
    const repeated = (counts.get(slot) ?? 0) > 1;
    const label = !repeated
      ? slot
      : testId === null
        ? `${slot}[#${index}]`
        : `${slot}[${testId}${(counts.get(id) ?? 0) > 1 ? `#${same}` : ''}]`;
    looks.set(repeated ? `${slot}#${index}` : slot, {
      label,
      look: describeLook(
        el,
        classAliases,
        labOnly.attrs[slot],
        labOnly.require,
        classesOf(labClasses[slot], el)?.split(' ').filter(Boolean),
        labOnly.skip?.[slot],
        extra,
      ),
    });
  }
  // Read first, then a frame before unmounting: an open Ark overlay sets up its dismissable layer
  // a frame after it renders (Zag `whenNode`), and warns when its node is already gone. jsdom runs
  // frames on its timer, so a suite on the fake clock (`setupOverlayTimers`) steps it instead.
  await (rs.isFakeTimers()
    ? act(async () => {
        rs.advanceTimersToNextFrame();
      })
    : act(() => new Promise(resolve => requestAnimationFrame(resolve))));
  unmount();
  return looks;
};

/**
 * Renders both trees and compares every slotted element that isn't hidden (see `slotOf`): sorted
 * class tokens and the attributes in LOOK_ATTRS. A repeated slot pairs by position. `aliases`
 * renames slots on both sides, for an Ark part whose scope isn't its widget's (a DS part rendering
 * its own `data-scope`). `classAliases` reads an Ark class token as the lab token that draws the
 * same thing (Ark's `focus-visible:` on a focused label is the lab's `has-focus-visible:`, since its
 * focused node is the input inside), or as nothing (`''`) for an Ark state the lab never sets; Ark
 * side only, so the lab must carry the aliased token. `labOnlyAttrs` names, per slot, attributes the lab
 * adds that Ark lacks (an a11y fix, not a look): they must be on every such lab element and are not
 * compared. `labOnlyClasses` names, per slot, the lab classes that draw what Ark sets as an inline
 * style (position from a CSS variable): they must be on every such lab element and are not compared.
 * Portaled elements (an open overlay's content) count too.
 * Resolves to '' when they match, else one line per difference.
 */
export const lookParity = async (
  lab: ReactElement,
  ark: ReactElement,
  opts: {
    ignoreSlots?: string[];
    aliases?: Record<string, string>;
    classAliases?: Record<string, string>;
    labOnlyAttrs?: Record<string, string[]>;
    /** A function reads the tokens off each element (they differ by orientation). */
    labOnlyClasses?: LabClasses;
    /** Per slot, attributes compared on neither side: Zag markup no look reads (`aria-expanded` on a leaf). */
    ignoreAttrs?: Record<string, string[]>;
    /** Runs on each tree after it renders and before it is read: a hover that opens a level. */
    prepare?: () => Promise<void>;
    /**
     * Attributes compared on both sides for this call, on top of LOOK_ATTRS (`data-invalid` on an
     * OTP cell). With `hidden`, hidden elements are compared instead of skipped (Avatar's image
     * and fallback toggle it).
     */
    extraAttrs?: string[];
  } = {},
): Promise<string> => {
  const ignore = opts.ignoreSlots ?? [];
  const aliases = opts.aliases ?? {};
  const attrs = opts.labOnlyAttrs ?? {};
  const skip = opts.ignoreAttrs;
  const labLooks = await collect(
    lab,
    ignore,
    aliases,
    {},
    { attrs, require: true, skip },
    opts.labOnlyClasses,
    opts.prepare,
    opts.extraAttrs,
  );
  const arkLooks = await collect(
    ark,
    ignore,
    aliases,
    opts.classAliases,
    { attrs, require: false, skip },
    {},
    opts.prepare,
    opts.extraAttrs,
  );
  const lines: string[] = [];
  for (const [key, { label, look }] of labLooks) {
    const ark = arkLooks.get(key);
    if (!ark) lines.push(`${label}: missing in ark`);
    else if (look.join(' ') !== ark.look.join(' ')) {
      lines.push(`${label}:\n  lab: ${look.join(' ')}\n  ark: ${ark.look.join(' ')}`);
    }
  }
  for (const [key, { label }] of arkLooks) {
    if (!labLooks.has(key)) lines.push(`${label}: missing in lab`);
  }
  return lines.join('\n');
};
