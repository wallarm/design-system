// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The marks an app writes on its own elements for the agent bridge: a change
// a person must make (`data-agent-confirm`), a change only a person may make,
// whatever `allow` answers (`data-agent-human`, ours), a region agents stay out of
// (`data-agent-hidden`) and values that never reach the model
// (`data-agent-secret`). Each covers its element and everything inside it, so
// one mark on a section covers every control in it. People see no
// difference: the marks change no behavior, style or ARIA, and only the
// bridge reads them. Ours: `Element.closest` (no shadow DOM crossing, D7), and
// the misspelled-mark check lives here on `kernel/dev.ts` (`WDS-B050`).
import { closest, DEV, devWarn } from '../kernel/dev';

const marks = ['data-agent-confirm', 'data-agent-hidden', 'data-agent-human', 'data-agent-secret'];

// Confirm text is page text that reaches the model and the person, so it's
// cut short, like a label would be.
function confirmOf(elements: Element[], mark = 'data-agent-confirm'): string | undefined {
  for (const el of elements) {
    const text = el.closest(`[${mark}]`)?.getAttribute(mark);
    if (text != null) {
      return text.trim().slice(0, 200) || 'This needs a person.';
    }
  }
}

// Ours (R268): what `data-agent-human` says, read like a confirm. A step on it fails whatever
// `allow` answers, without asking it.
const humanOnly = (elements: Element[]): string | undefined =>
  confirmOf(elements, 'data-agent-human');

const isOffLimits = (elements: Element[]): boolean =>
  elements.some(el => el.closest('[data-agent-hidden]'));

const isSecret = (elements: Element[]): boolean =>
  elements.some(el => el.closest('[data-agent-secret]'));

// An element's text as it reads, with its spaces collapsed, and without the text of the
// elements in `skip`, like a tree branch's child items, of `data-agent-hidden` or of what a
// screen reader skips, like an item's check mark: "Ada Lovelace", not "✓ Ada Lovelace".
function textOf(el: Element, skip: Element[] = []): string {
  let text = '';
  const walk = (node: Node) => {
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (
        child instanceof Element &&
        !skip.includes(child) &&
        !child.hasAttribute('data-agent-hidden') &&
        child.getAttribute('aria-hidden') !== 'true'
      ) {
        walk(child);
      }
    }
  };
  walk(el);
  return text.replace(/\s+/g, ' ').trim();
}

// Elements already checked, per realm, so two copies of the bridge warn once per element. Its shape
// is a protocol between package copies: change it only with a new key.
const marked = ((globalThis as Record<symbol, unknown>)[Symbol.for('wds.agent.marked@1')] ??=
  new WeakSet<Element>()) as WeakSet<Element>;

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

export { checkMarks, confirmOf, humanOnly, isOffLimits, isSecret, textOf };
