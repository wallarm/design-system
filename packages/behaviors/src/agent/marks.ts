// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The marks an app writes on its own elements for the agent bridge: a change
// a person must make (`data-agent-confirm`), a change only a person may make,
// whatever `allow` answers (`data-agent-human`, ours), a region agents stay out of
// (`data-agent-hidden`) and values that never reach the model
// (`data-agent-secret`). Each covers its element and everything inside it, so
// one mark on a section covers every control in it. People see no
// difference: the marks change no behavior, style or ARIA, and only the
// bridge reads them. Ours: `Element.closest` (no shadow DOM crossing, D7), and
// the misspelled-mark check lives here on `kernel/dev.ts` (`WDS-B050`).

import { DEV, devWarn } from '#dev';

import {
  accessibleName,
  apart,
  labelElements,
  namedByContent,
  roleOf,
} from '../kernel/accessibleName';
import { closest } from '../kernel/closest';
import { shared, viewOf } from '../kernel/narrow';

const marks = ['data-agent-confirm', 'data-agent-hidden', 'data-agent-human', 'data-agent-secret'];

// Confirm text is page text that reaches the model and the person, so it's
// cut short, like a label would be. Every distinct mark a step touches is
// shown, so approving one warning never approves another unseen.
function confirmOf(elements: Element[], mark = 'data-agent-confirm'): string | undefined {
  const texts = new Set<string>();
  for (const el of elements) {
    const text = el.closest(`[${mark}]`)?.getAttribute(mark);
    if (text != null) {
      // A bare mark is `""` in HTML and `"true"` from JSX: neither is a sentence.
      const said = text.trim() === 'true' ? '' : text.trim();
      texts.add(said.slice(0, 200) || 'This needs a person.');
    }
  }
  return texts.size ? [...texts].join('; ') : undefined;
}

// Ours (R268): what `data-agent-human` says, read like a confirm. A step on it fails whatever
// `allow` answers, without asking it.
const humanOnly = (elements: Element[]): string | undefined =>
  confirmOf(elements, 'data-agent-human');

const isOffLimits = (elements: Element[]): boolean =>
  elements.some(el => el.closest('[data-agent-hidden]'));

const isSecret = (elements: Element[]): boolean =>
  elements.some(el => el.closest('[data-agent-secret]'));

// Not the page's text: what a field holds, like a textarea's value, and
// what `hidden` takes off the page.
const unread = 'input, select, textarea, [hidden]';

// An element's text as it reads, with its spaces collapsed and one between its blocks, and
// without the text of the elements in `skip`, like a tree branch's child items, of `data-agent-hidden`
// or of what a screen reader skips, like an item's check mark: "Ada Lovelace", not "✓ Ada Lovelace".
function textOf(el: Element, skip: Element[] = []): string {
  let text = '';
  const walk = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (
        child instanceof Element &&
        !skip.includes(child) &&
        !child.matches(unread) &&
        !child.hasAttribute('data-agent-hidden') &&
        child.getAttribute('aria-hidden') !== 'true'
      ) {
        const before = text;
        text = '';
        walk(child);
        // Only where it has text, since asking for its styles costs.
        const own = text.trim() && apart(child, text) ? ` ${text} ` : text;
        text = before + own;
      }
    }
  };
  walk(el);
  return text.replace(/\s+/g, ' ').trim();
}

const namersOf = (el: Element) => {
  const root = el.getRootNode();
  const { Document, DocumentFragment } = viewOf(el);
  const scope = root instanceof Document || root instanceof DocumentFragment ? root : undefined;
  return (el.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .flatMap(id => (id && scope?.getElementById(id)) || []);
};

// An element's accessible name without what `data-agent-hidden` keeps from
// agents, or a `data-agent-secret` source: a heading inside one names nothing,
// and one that holds some names with its other text.
function nameOf(el: Element): string {
  const by = namersOf(el);
  const labels = labelElements(el);
  const legend =
    el.localName === 'fieldset'
      ? [...el.children].filter(child => child.localName === 'legend').slice(0, 1)
      : [];
  const content = namedByContent.has(roleOf(el)) ? [el] : [];
  const sources = [...by, ...labels, ...legend, ...content];
  const within = sources.flatMap(source =>
    [...source.querySelectorAll('[aria-labelledby]')].flatMap(namersOf),
  );
  const read = [...sources, ...within];
  // A source inside a secret region the element isn't in is secret too, like a heading it points to.
  const marked = (source: Element) => {
    const region = source.closest('[data-agent-secret]');
    return source !== el && !!region && (region === source || !region.contains(el));
  };
  if (
    !isOffLimits(read) &&
    !isSecret(legend) &&
    !read.some(
      source => marked(source) || source.querySelector('[data-agent-hidden], [data-agent-secret]'),
    )
  ) {
    return accessibleName(el);
  }
  const shown = (elements: Element[]) =>
    elements
      .filter(each => !isOffLimits([each]) && !marked(each))
      .map(each => textOf(each, [...each.querySelectorAll('[data-agent-secret]')]))
      .join(' ')
      .trim();
  return (
    shown(by) ||
    el.getAttribute('aria-label')?.trim() ||
    shown(labels) ||
    (isSecret(legend) ? '' : shown(legend)) ||
    shown(content)
  );
}

// Elements already checked, per realm, so two copies of the bridge warn once per element. Its shape
// is a protocol between package copies: change it only with a new key.
const marked = shared(
  'wds.agent.marked@1',
  (value): value is WeakSet<Element> => value instanceof WeakSet,
  () => new WeakSet<Element>(),
);

/**
 * Warns about a misspelled agent mark, like `data-agent-confim`, on the
 * elements or their ancestors, once per element. Only near misses warn: an
 * app may use `data-agent-*` for its own data, like a support agent's id.
 */
function checkMarks(elements: Element[]): void {
  if (!DEV) return;
  for (const start of elements) {
    for (let el: Element | null = start; el && !marked.has(el); el = el.parentElement) {
      marked.add(el);
      for (const { name } of el.attributes) {
        const near =
          name.startsWith('data-agent-') && !marks.includes(name) && closest(name, marks);
        if (near) {
          devWarn(
            'WDS-B050',
            `[behaviors] ${name} isn't an agent mark, so it does nothing. Did you mean ${near}?`,
          );
        }
      }
    }
  }
}

export { checkMarks, confirmOf, humanOnly, isOffLimits, isSecret, nameOf, textOf, unread };
